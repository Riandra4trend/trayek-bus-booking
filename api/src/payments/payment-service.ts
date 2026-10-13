import {
	BOOKING_STATUS,
	ERROR_CODE,
	PAYMENT_STATUS,
	type TPayment,
	type TPaymentMethod,
} from "@trayek/contracts";
import { OPEN_STATUSES, type TBookingRecord } from "../bookings/booking-repo";
import { transitionStatement } from "../bookings/booking-status-repo";
import { ensureOpenBooking } from "../bookings/passenger-service";
import { ensure } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { ID_PREFIX, newId } from "../platform/ids";
import { LOG_EVENT } from "../shared/log-events";
import type { TPaymentProvider } from "./mock-provider";
import { findLatestPayment, insertPaymentStatement, type TPaymentRecord } from "./payment-repo";
import { toPaymentView } from "./payment-view";

const reusable = (
	payment: TPaymentRecord | null,
	method: TPaymentMethod,
	now: number,
): payment is TPaymentRecord =>
	payment !== null &&
	payment.method === method &&
	payment.status === PAYMENT_STATUS.PENDING &&
	payment.expiresAt > now;

export const startPayment = async (
	deps: TRequestDeps,
	provider: TPaymentProvider,
	booking: TBookingRecord,
	method: TPaymentMethod,
): Promise<TPayment> => {
	ensureOpenBooking(booking, deps.now);
	ensure(booking.contact !== null, ERROR_CODE.BOOKING_NOT_PAYABLE);
	const latest = await findLatestPayment(deps.env.DB, booking.id);
	if (reusable(latest, method, deps.now)) {
		return toPaymentView(latest, deps.now);
	}
	const expiresAt = booking.expiresAt - deps.config.paymentMarginMs;
	ensure(expiresAt > deps.now, ERROR_CODE.HOLD_EXPIRED);
	const paymentId = newId(ID_PREFIX.PAYMENT);
	const charge = await provider.createCharge({
		paymentId,
		bookingCode: booking.code,
		amount: booking.amount,
		method,
		expiresAt,
	});
	const payment: TPaymentRecord = {
		id: paymentId,
		bookingId: booking.id,
		providerRef: charge.providerRef,
		method,
		status: PAYMENT_STATUS.PENDING,
		amount: booking.amount,
		qrisPayload: charge.qrisPayload,
		vaNumber: charge.vaNumber,
		bankName: charge.bankName,
		expiresAt,
		paidAt: null,
		createdAt: deps.now,
		updatedAt: deps.now,
	};
	await deps.env.DB.batch([
		insertPaymentStatement(deps.env.DB, payment),
		transitionStatement(deps.env.DB, booking.id, OPEN_STATUSES, BOOKING_STATUS.PENDING_PAYMENT, deps.now),
	]);
	deps.logger.info(LOG_EVENT.PAYMENT_CREATED, { booking_code: booking.code, method, payment_id: paymentId });
	return toPaymentView(payment, deps.now);
};
