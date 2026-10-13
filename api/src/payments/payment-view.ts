import { PAYMENT_STATUS, type TPayment } from "@trayek/contracts";
import type { TPaymentRecord } from "./payment-repo";

export const toPaymentView = (payment: TPaymentRecord, now: number): TPayment => ({
	id: payment.id,
	method: payment.method,
	status:
		payment.status === PAYMENT_STATUS.PENDING && payment.expiresAt <= now
			? PAYMENT_STATUS.EXPIRED
			: payment.status,
	amount: payment.amount,
	expiresAt: payment.expiresAt,
	qrisPayload: payment.qrisPayload,
	vaNumber: payment.vaNumber,
	bankName: payment.bankName,
	paidAt: payment.paidAt,
});
