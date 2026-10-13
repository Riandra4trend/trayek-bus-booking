import {
	ERROR_CODE,
	PAYMENT_STATUS,
	type TConfirmOutcome,
	type TWebhookAck,
	type TWebhookEvent,
	webhookEventSchema,
} from "@trayek/contracts";
import { match } from "ts-pattern";
import { findBookingById } from "../bookings/booking-repo";
import { planConfirmation, planRelease } from "../bookings/confirm-service";
import { requireSecret } from "../platform/config";
import { appError, required } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { parseJson, parseWith, VALIDATION_LOCATION } from "../platform/http/validate";
import { toEpochSeconds } from "../platform/time";
import { LOG_EVENT } from "../shared/log-events";
import {
	eventProcessedStatement,
	findPaymentByRef,
	paymentStatusStatement,
	recordEvent,
} from "./payment-repo";
import { allowedSources, applyPaymentEvent, effectOf, IGNORE_REASON, PAYMENT_EFFECT } from "./state-machine";
import { VERIFY_RESULT, verifyWebhook } from "./webhook-signature";

export const WEBHOOK_RESULT = {
	AMOUNT_MISMATCH: "amount_mismatch",
	APPLIED: "applied",
} as const;

export type TSignedRequest = {
	rawBody: string;
	timestamp: string | undefined;
	signature: string | undefined;
};

const ack = (partial: Partial<TWebhookAck>): TWebhookAck => ({
	received: true,
	duplicate: false,
	applied: false,
	paymentStatus: null,
	outcome: null,
	reason: null,
	...partial,
});

export const verifySignedRequest = async (
	deps: TRequestDeps,
	request: TSignedRequest,
): Promise<TWebhookEvent> => {
	const verdict = await verifyWebhook({
		secret: requireSecret(deps.env.WEBHOOK_SECRET),
		timestampHeader: request.timestamp,
		signatureHeader: request.signature,
		rawBody: request.rawBody,
		nowSeconds: toEpochSeconds(deps.now),
		toleranceSeconds: deps.config.webhookToleranceSec,
	});
	if (verdict !== VERIFY_RESULT.VALID) {
		deps.logger.warn(LOG_EVENT.WEBHOOK_REJECTED, { verdict });
		throw appError(
			verdict === VERIFY_RESULT.STALE
				? ERROR_CODE.WEBHOOK_TIMESTAMP_STALE
				: ERROR_CODE.WEBHOOK_SIGNATURE_INVALID,
		);
	}
	return parseWith(webhookEventSchema, parseJson(request.rawBody), VALIDATION_LOCATION.BODY);
};

export const processEvent = async (deps: TRequestDeps, event: TWebhookEvent): Promise<TWebhookAck> => {
	const db = deps.env.DB;
	const payment = required(await findPaymentByRef(db, event.data.payment_ref), ERROR_CODE.PAYMENT_NOT_FOUND);
	const recorded = await recordEvent(db, event, payment.id, deps.now);
	if (recorded.processed) {
		deps.logger.info(LOG_EVENT.WEBHOOK_DUPLICATE, { event_id: event.id });
		return ack({ duplicate: true, paymentStatus: payment.status });
	}
	if (event.data.amount !== payment.amount) {
		deps.logger.warn(LOG_EVENT.WEBHOOK_AMOUNT_MISMATCH, { event_id: event.id, payment_id: payment.id });
		await eventProcessedStatement(db, event.id, WEBHOOK_RESULT.AMOUNT_MISMATCH, deps.now).run();
		return ack({ paymentStatus: payment.status, reason: WEBHOOK_RESULT.AMOUNT_MISMATCH });
	}
	const transition = applyPaymentEvent(payment.status, event.type);
	const rerun = !transition.applied && transition.reason === IGNORE_REASON.SAME_STATE;
	if (!transition.applied && !rerun) {
		deps.logger.info(LOG_EVENT.WEBHOOK_IGNORED, { event_id: event.id, reason: transition.reason });
		await eventProcessedStatement(db, event.id, transition.reason, deps.now).run();
		return ack({ paymentStatus: payment.status, reason: transition.reason });
	}
	const target = transition.applied ? transition.to : payment.status;
	const booking = required(await findBookingById(db, payment.bookingId), ERROR_CODE.BOOKING_NOT_FOUND);
	const effect = transition.applied ? transition.effect : effectOf(target);
	const plan = await match(effect)
		.with(PAYMENT_EFFECT.CONFIRM_BOOKING, () => planConfirmation(deps, booking))
		.with(PAYMENT_EFFECT.RELEASE_HOLD, async () => ({
			outcome: null,
			statements: await planRelease(deps, booking),
		}))
		.with(PAYMENT_EFFECT.RECORD_ONLY, () => Promise.resolve({ outcome: null, statements: [] }))
		.exhaustive();
	const paidAt = target === PAYMENT_STATUS.PAID ? deps.now : null;
	await db.batch([
		paymentStatusStatement(db, payment.id, allowedSources(target), target, paidAt, deps.now),
		...plan.statements,
		eventProcessedStatement(db, event.id, `${WEBHOOK_RESULT.APPLIED}:${target}`, deps.now),
	]);
	const outcome: TConfirmOutcome | null = plan.outcome;
	deps.logger.info(LOG_EVENT.WEBHOOK_APPLIED, { event_id: event.id, status: target, outcome });
	return ack({ applied: transition.applied, paymentStatus: target, outcome });
};
