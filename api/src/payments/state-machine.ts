import { A, D } from "@mobily/ts-belt";
import {
	PAYMENT_EVENT_TYPE,
	PAYMENT_STATUS,
	type TPaymentEventType,
	type TPaymentStatus,
} from "@trayek/contracts";
import { match } from "ts-pattern";

export const PAYMENT_EFFECT = {
	CONFIRM_BOOKING: "CONFIRM_BOOKING",
	RELEASE_HOLD: "RELEASE_HOLD",
	RECORD_ONLY: "RECORD_ONLY",
} as const;
export type TPaymentEffect = (typeof PAYMENT_EFFECT)[keyof typeof PAYMENT_EFFECT];

const PAYMENT_STATUSES: readonly TPaymentStatus[] = D.values(PAYMENT_STATUS);

export const IGNORE_REASON = {
	SAME_STATE: "same_state",
	OUT_OF_ORDER: "out_of_order",
	NOT_REFUNDABLE: "not_refundable",
} as const;
export type TIgnoreReason = (typeof IGNORE_REASON)[keyof typeof IGNORE_REASON];

export type TTransition =
	| { applied: true; from: TPaymentStatus; to: TPaymentStatus; effect: TPaymentEffect }
	| { applied: false; from: TPaymentStatus; reason: TIgnoreReason };

const PRECEDENCE: Record<TPaymentStatus, number> = {
	[PAYMENT_STATUS.PENDING]: 0,
	[PAYMENT_STATUS.FAILED]: 1,
	[PAYMENT_STATUS.EXPIRED]: 1,
	[PAYMENT_STATUS.PAID]: 2,
	[PAYMENT_STATUS.REFUNDED]: 3,
};

export const targetStatus = (event: TPaymentEventType): TPaymentStatus =>
	match(event)
		.with(PAYMENT_EVENT_TYPE.PAID, () => PAYMENT_STATUS.PAID)
		.with(PAYMENT_EVENT_TYPE.FAILED, () => PAYMENT_STATUS.FAILED)
		.with(PAYMENT_EVENT_TYPE.EXPIRED, () => PAYMENT_STATUS.EXPIRED)
		.with(PAYMENT_EVENT_TYPE.REFUNDED, () => PAYMENT_STATUS.REFUNDED)
		.exhaustive();

export const effectOf = (status: TPaymentStatus): TPaymentEffect =>
	match(status)
		.with(PAYMENT_STATUS.PAID, () => PAYMENT_EFFECT.CONFIRM_BOOKING)
		.with(PAYMENT_STATUS.EXPIRED, () => PAYMENT_EFFECT.RELEASE_HOLD)
		.with(
			PAYMENT_STATUS.FAILED,
			PAYMENT_STATUS.REFUNDED,
			PAYMENT_STATUS.PENDING,
			() => PAYMENT_EFFECT.RECORD_ONLY,
		)
		.exhaustive();

export const allowedSources = (target: TPaymentStatus): readonly TPaymentStatus[] =>
	target === PAYMENT_STATUS.REFUNDED
		? [PAYMENT_STATUS.PAID]
		: A.filter(PAYMENT_STATUSES, (status) => PRECEDENCE[status] < PRECEDENCE[target]);

export const applyPaymentEvent = (current: TPaymentStatus, event: TPaymentEventType): TTransition => {
	const target = targetStatus(event);
	return match({ target, current })
		.when(
			(states) => states.target === states.current,
			(): TTransition => ({ applied: false, from: current, reason: IGNORE_REASON.SAME_STATE }),
		)
		.when(
			(states) => states.target === PAYMENT_STATUS.REFUNDED && states.current !== PAYMENT_STATUS.PAID,
			(): TTransition => ({ applied: false, from: current, reason: IGNORE_REASON.NOT_REFUNDABLE }),
		)
		.when(
			(states) => PRECEDENCE[states.target] <= PRECEDENCE[states.current],
			(): TTransition => ({ applied: false, from: current, reason: IGNORE_REASON.OUT_OF_ORDER }),
		)
		.otherwise((): TTransition => ({ applied: true, from: current, to: target, effect: effectOf(target) }));
};
