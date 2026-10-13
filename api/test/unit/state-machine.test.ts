import { A } from "@mobily/ts-belt";
import { PAYMENT_EVENT_TYPE, PAYMENT_STATUS, type TPaymentStatus } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import {
	allowedSources,
	applyPaymentEvent,
	IGNORE_REASON,
	PAYMENT_EFFECT,
} from "../../src/payments/state-machine";

const finalStatus = (
	events: readonly (typeof PAYMENT_EVENT_TYPE)[keyof typeof PAYMENT_EVENT_TYPE][],
): TPaymentStatus =>
	A.reduce(events, PAYMENT_STATUS.PENDING as TPaymentStatus, (status, event) => {
		const transition = applyPaymentEvent(status, event);
		return transition.applied ? transition.to : status;
	});

describe("payment state machine", () => {
	it("confirms the booking when a pending payment is paid", () => {
		expect(applyPaymentEvent(PAYMENT_STATUS.PENDING, PAYMENT_EVENT_TYPE.PAID)).toEqual({
			applied: true,
			from: PAYMENT_STATUS.PENDING,
			to: PAYMENT_STATUS.PAID,
			effect: PAYMENT_EFFECT.CONFIRM_BOOKING,
		});
	});

	it("releases the hold on expiry and only records a failure", () => {
		expect(applyPaymentEvent(PAYMENT_STATUS.PENDING, PAYMENT_EVENT_TYPE.EXPIRED)).toMatchObject({
			applied: true,
			effect: PAYMENT_EFFECT.RELEASE_HOLD,
		});
		expect(applyPaymentEvent(PAYMENT_STATUS.PENDING, PAYMENT_EVENT_TYPE.FAILED)).toMatchObject({
			applied: true,
			effect: PAYMENT_EFFECT.RECORD_ONLY,
		});
	});

	it("ignores a late expiry or failure that arrives after the payment", () => {
		expect(applyPaymentEvent(PAYMENT_STATUS.PAID, PAYMENT_EVENT_TYPE.EXPIRED)).toEqual({
			applied: false,
			from: PAYMENT_STATUS.PAID,
			reason: IGNORE_REASON.OUT_OF_ORDER,
		});
		expect(applyPaymentEvent(PAYMENT_STATUS.PAID, PAYMENT_EVENT_TYPE.FAILED)).toMatchObject({
			applied: false,
			reason: IGNORE_REASON.OUT_OF_ORDER,
		});
	});

	it("still accepts money that lands after an expiry or a failure", () => {
		expect(applyPaymentEvent(PAYMENT_STATUS.EXPIRED, PAYMENT_EVENT_TYPE.PAID)).toMatchObject({
			applied: true,
			to: PAYMENT_STATUS.PAID,
		});
		expect(applyPaymentEvent(PAYMENT_STATUS.FAILED, PAYMENT_EVENT_TYPE.PAID)).toMatchObject({
			applied: true,
			to: PAYMENT_STATUS.PAID,
		});
	});

	it("reaches the same final state in every arrival order", () => {
		const { FAILED, PAID, EXPIRED } = PAYMENT_EVENT_TYPE;
		const orders = [
			[FAILED, PAID, EXPIRED],
			[FAILED, EXPIRED, PAID],
			[PAID, FAILED, EXPIRED],
			[PAID, EXPIRED, FAILED],
			[EXPIRED, FAILED, PAID],
			[EXPIRED, PAID, FAILED],
		];
		expect(A.uniq(A.map(orders, finalStatus))).toEqual([PAYMENT_STATUS.PAID]);
	});

	it("refunds only paid payments and treats repeats as the same state", () => {
		expect(applyPaymentEvent(PAYMENT_STATUS.PENDING, PAYMENT_EVENT_TYPE.REFUNDED)).toMatchObject({
			applied: false,
			reason: IGNORE_REASON.NOT_REFUNDABLE,
		});
		expect(applyPaymentEvent(PAYMENT_STATUS.PAID, PAYMENT_EVENT_TYPE.REFUNDED)).toMatchObject({
			applied: true,
			to: PAYMENT_STATUS.REFUNDED,
		});
		expect(applyPaymentEvent(PAYMENT_STATUS.PAID, PAYMENT_EVENT_TYPE.PAID)).toMatchObject({
			applied: false,
			reason: IGNORE_REASON.SAME_STATE,
		});
	});

	it("derives the SQL guard from the same precedence", () => {
		expect(allowedSources(PAYMENT_STATUS.PAID)).toEqual([
			PAYMENT_STATUS.PENDING,
			PAYMENT_STATUS.FAILED,
			PAYMENT_STATUS.EXPIRED,
		]);
		expect(allowedSources(PAYMENT_STATUS.EXPIRED)).toEqual([PAYMENT_STATUS.PENDING]);
		expect(allowedSources(PAYMENT_STATUS.REFUNDED)).toEqual([PAYMENT_STATUS.PAID]);
	});
});
