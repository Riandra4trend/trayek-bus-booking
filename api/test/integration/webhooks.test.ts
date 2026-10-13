import { A } from "@mobily/ts-belt";
import {
	BOOKING_STATUS,
	CONFIRM_OUTCOME,
	PAYMENT_EVENT_TYPE,
	PAYMENT_STATUS,
	type TWebhookAck,
} from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { getBooking, holdOk, postWebhook, readJson } from "../helpers/api";
import { expireHoldNow, paymentEvent, pendingPayment, ticketCount } from "../helpers/payments";

describe("payment webhook processing", () => {
	it("processes a redelivered event exactly once", async () => {
		const { held, payment } = await pendingPayment(["2A", "2B"]);
		const paid = paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID);
		const first = await readJson<TWebhookAck>(await postWebhook(paid));
		const second = await readJson<TWebhookAck>(await postWebhook(paid));
		expect(first).toMatchObject({ applied: true, duplicate: false, outcome: CONFIRM_OUTCOME.CONFIRMED });
		expect(second).toMatchObject({ duplicate: true });
		expect(await ticketCount(held.code)).toBe(2);
	});

	it("issues tickets once when the provider sends a second paid event with a new id", async () => {
		const { held, payment } = await pendingPayment(["2C"]);
		await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID));
		const again = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID)),
		);
		expect(again).toMatchObject({ applied: false, duplicate: false, paymentStatus: PAYMENT_STATUS.PAID });
		expect(await ticketCount(held.code)).toBe(1);
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.CONFIRMED);
	});

	it("converges on one confirmation when the same event is delivered concurrently", async () => {
		const { held, payment } = await pendingPayment(["3A", "3B"]);
		const paid = paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID);
		const responses = await Promise.all(A.makeWithIndex(5, () => postWebhook(paid)));
		expect(A.every(responses, (response) => response.status === 200)).toBe(true);
		expect(await ticketCount(held.code)).toBe(2);
		const booking = await getBooking(held);
		expect(booking.status).toBe(BOOKING_STATUS.CONFIRMED);
		expect(booking.payment?.status).toBe(PAYMENT_STATUS.PAID);
	});

	it("keeps a paid booking confirmed when an older expiry event arrives late", async () => {
		const { held, payment } = await pendingPayment();
		await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID));
		const late = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.EXPIRED)),
		);
		expect(late).toMatchObject({
			applied: false,
			reason: "out_of_order",
			paymentStatus: PAYMENT_STATUS.PAID,
		});
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.CONFIRMED);
	});

	it("confirms money that lands after the payment expired while the seat is still free", async () => {
		const { held, payment } = await pendingPayment();
		await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.EXPIRED));
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.EXPIRED);
		const late = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID)),
		);
		expect(late).toMatchObject({ applied: true, outcome: CONFIRM_OUTCOME.REACQUIRED });
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.CONFIRMED);
	});

	it("moves a late payer to another seat when theirs was resold", async () => {
		const { held, payment, tripId } = await pendingPayment(["3B"], 0, 2);
		await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.EXPIRED));
		await holdOk(tripId, 1, 2, ["3B"]);
		const late = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID)),
		);
		expect(late.outcome).toBe(CONFIRM_OUTCOME.REASSIGNED);
		const booking = await getBooking(held);
		expect(booking.status).toBe(BOOKING_STATUS.CONFIRMED);
		expect(booking.seats).not.toContain("3B");
		expect(A.head(booking.passengers)?.seat).toBe(A.head(booking.seats));
	});

	it("marks a refund when a late payment finds the bus full", async () => {
		const { held, payment, tripId } = await pendingPayment(["1A"]);
		await expireHoldNow(held.code);
		await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.EXPIRED));
		await holdOk(tripId, 0, 3, ["1A", "1B", "1C", "2A", "2B", "2C"]);
		await holdOk(tripId, 0, 3, ["3A", "3B", "3C", "4A", "4B", "4C"]);
		const late = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID)),
		);
		expect(late.outcome).toBe(CONFIRM_OUTCOME.UNAVAILABLE);
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.REFUND_REQUIRED);
	});

	it("records a failed attempt without releasing the seats", async () => {
		const { held, payment } = await pendingPayment();
		const failed = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.FAILED)),
		);
		expect(failed).toMatchObject({ applied: true, paymentStatus: PAYMENT_STATUS.FAILED });
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.PENDING_PAYMENT);
	});

	it("answers 404 for an unknown payment reference", async () => {
		const { payment } = await pendingPayment();
		const response = await postWebhook(
			paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID, { payment_ref: "mock_pay_UNKNOWN0000" }),
		);
		expect(response.status).toBe(404);
	});
});
