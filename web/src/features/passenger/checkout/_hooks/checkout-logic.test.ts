import { BOOKING_STATUS, PAYMENT_STATUS, type TBooking, type TPayment } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";
import { PAYMENT_VIEW, paymentView } from "./use-checkout-flow";
import { countdownAt } from "./use-countdown";
import { collectErrors, FORM_FIELD } from "./use-passenger-form";

const booking = (status: TBooking["status"], paymentStatus: TPayment["status"] | null): TBooking =>
	({
		status,
		payment: paymentStatus === null ? null : ({ status: paymentStatus } as TPayment),
	}) as TBooking;

describe("hold countdown", () => {
	it("reports remaining time, urgency and expiry", () => {
		expect(countdownAt(10_000 + 5 * 60_000, 10_000, 10 * 60_000)).toMatchObject({
			label: "05:00",
			urgent: false,
			expired: false,
			progress: 0.5,
		});
		expect(countdownAt(100_000, 10_000, 600_000)).toMatchObject({ label: "01:30", urgent: true });
		expect(countdownAt(5_000, 10_000, 600_000)).toMatchObject({ expired: true, label: "00:00" });
	});
});

describe("passenger form validation", () => {
	it("accepts a valid Indonesian mobile number in common formats", () => {
		expect(collectErrors("Rina Pratama", "0812-0000-4321", "", { "1A": "Rina Pratama" })).toEqual({});
		expect(collectErrors("Rina Pratama", "+62 812 0000 4321", "rina@example.com", {})).toEqual({});
	});

	it("flags short names, foreign numbers, bad e-mail and empty passenger names", () => {
		expect(collectErrors("R", "12345", "rina@", { "2B": "" })).toEqual({
			[FORM_FIELD.NAME]: CHECKOUT_MESSAGE.INVALID_NAME,
			[FORM_FIELD.PHONE]: CHECKOUT_MESSAGE.INVALID_PHONE,
			[FORM_FIELD.EMAIL]: CHECKOUT_MESSAGE.INVALID_EMAIL,
			"2B": CHECKOUT_MESSAGE.INVALID_NAME,
		});
	});
});

describe("payment page view", () => {
	it("shows instructions while a payment is pending and methods otherwise", () => {
		expect(paymentView(booking(BOOKING_STATUS.PENDING_PAYMENT, PAYMENT_STATUS.PENDING), false, false)).toBe(
			PAYMENT_VIEW.AWAITING,
		);
		expect(paymentView(booking(BOOKING_STATUS.PENDING_PAYMENT, PAYMENT_STATUS.PENDING), false, true)).toBe(
			PAYMENT_VIEW.CHOOSE,
		);
		expect(paymentView(booking(BOOKING_STATUS.HELD, PAYMENT_STATUS.FAILED), false, false)).toBe(
			PAYMENT_VIEW.CHOOSE,
		);
	});

	it("prefers the refund and expiry states over the payment form", () => {
		expect(paymentView(booking(BOOKING_STATUS.REFUND_REQUIRED, PAYMENT_STATUS.PAID), true, false)).toBe(
			PAYMENT_VIEW.REFUND,
		);
		expect(paymentView(booking(BOOKING_STATUS.HELD, null), true, false)).toBe(PAYMENT_VIEW.EXPIRED);
		expect(paymentView(booking(BOOKING_STATUS.EXPIRED, PAYMENT_STATUS.EXPIRED), false, false)).toBe(
			PAYMENT_VIEW.EXPIRED,
		);
	});
});
