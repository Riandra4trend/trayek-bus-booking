import { A } from "@mobily/ts-belt";
import {
	PAYMENT_EVENT_TYPE,
	PAYMENT_METHOD,
	SIMULATED_OUTCOME,
	type TPaymentEventType,
	type TPaymentMethod,
	type TSimulatedOutcome,
	type TWebhookEvent,
} from "@trayek/contracts";
import { match } from "ts-pattern";
import { sha256Hex } from "../platform/encoding";
import { toEpochSeconds } from "../platform/time";
import type { TPaymentRecord } from "./payment-repo";

export const MOCK_PROVIDER = {
	REF_PREFIX: "mock_",
	EVENT_PREFIX: "mockevt_",
	BANK_NAME: "Bank Demo",
	QRIS_PREFIX: "TRAYEK-DEMO-QRIS",
	VA_PREFIX: "9990",
	VA_DIGITS: 12,
	PAYLOAD_SEPARATOR: "|",
} as const;

export type TChargeRequest = {
	paymentId: string;
	bookingCode: string;
	amount: number;
	method: TPaymentMethod;
	expiresAt: number;
};

export type TCharge = {
	providerRef: string;
	qrisPayload: string | null;
	vaNumber: string | null;
	bankName: string | null;
};

export type TPaymentProvider = {
	createCharge: (request: TChargeRequest) => Promise<TCharge>;
};

const virtualAccountNumber = async (paymentId: string): Promise<string> => {
	const digest = await sha256Hex(paymentId);
	const digits = BigInt(`0x${digest.slice(0, 15)}`)
		.toString()
		.padStart(MOCK_PROVIDER.VA_DIGITS, "0");
	return `${MOCK_PROVIDER.VA_PREFIX}${digits.slice(-MOCK_PROVIDER.VA_DIGITS)}`;
};

export const createMockProvider = (): TPaymentProvider => ({
	createCharge: async (request) => {
		const isQris = request.method === PAYMENT_METHOD.QRIS;
		return {
			providerRef: `${MOCK_PROVIDER.REF_PREFIX}${request.paymentId}`,
			qrisPayload: isQris
				? A.join(
						[MOCK_PROVIDER.QRIS_PREFIX, request.bookingCode, request.paymentId, String(request.amount)],
						MOCK_PROVIDER.PAYLOAD_SEPARATOR,
					)
				: null,
			vaNumber: isQris ? null : await virtualAccountNumber(request.paymentId),
			bankName: isQris ? null : MOCK_PROVIDER.BANK_NAME,
		};
	},
});

export const eventTypeFor = (outcome: TSimulatedOutcome): TPaymentEventType =>
	match(outcome)
		.with(SIMULATED_OUTCOME.PAID, () => PAYMENT_EVENT_TYPE.PAID)
		.with(SIMULATED_OUTCOME.FAILED, () => PAYMENT_EVENT_TYPE.FAILED)
		.with(SIMULATED_OUTCOME.EXPIRED, () => PAYMENT_EVENT_TYPE.EXPIRED)
		.exhaustive();

export const buildMockEvent = (
	payment: TPaymentRecord,
	type: TPaymentEventType,
	now: number,
	eventId: string = `${MOCK_PROVIDER.EVENT_PREFIX}${crypto.randomUUID()}`,
): TWebhookEvent => ({
	id: eventId,
	type,
	created: toEpochSeconds(now),
	data: { payment_ref: payment.providerRef, amount: payment.amount, method: payment.method },
});
