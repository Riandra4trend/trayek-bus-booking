import type { UseMutationResult } from "@tanstack/react-query";
import {
	BOOKING_STATUS,
	PAYMENT_STATUS,
	type TBooking,
	type TPassengersInput,
	type TPayment,
	type TPaymentMethod,
	type TSimulatedOutcome,
	type TWebhookAck,
} from "@trayek/contracts";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { match } from "ts-pattern";
import { APP_ROUTE, bookingPath } from "../../../../shared/routes";
import { useSavePassengers, useSimulatePayment, useStartPayment } from "./use-checkout-actions";
import { type TCountdown, useCountdown } from "./use-countdown";
import { type TPassengerForm, usePassengerForm } from "./use-passenger-form";

const HOLD_WINDOW_MS = 10 * 60_000;

const useTicketRedirect = (booking: TBooking): void => {
	const navigate = useNavigate();
	useEffect(() => {
		if (booking.status === BOOKING_STATUS.CONFIRMED) {
			navigate(bookingPath(APP_ROUTE.TICKETS, booking.code), { replace: true });
		}
	}, [booking.status, booking.code, navigate]);
};

export type TDetailsFlow = {
	form: TPassengerForm;
	save: UseMutationResult<TBooking, Error, TPassengersInput>;
	countdown: TCountdown;
	expired: boolean;
	submit: () => void;
};

export const useDetailsFlow = (booking: TBooking): TDetailsFlow => {
	const form = usePassengerForm(booking);
	const save = useSavePassengers(booking.code);
	const countdown = useCountdown(booking.expiresAt, HOLD_WINDOW_MS);
	useTicketRedirect(booking);
	return {
		form,
		save,
		countdown,
		expired: countdown.expired || booking.status === BOOKING_STATUS.EXPIRED,
		submit: () => {
			const input = form.validate();
			if (input !== null) {
				save.mutate(input);
			}
		},
	};
};

export const PAYMENT_VIEW = {
	REFUND: "refund",
	EXPIRED: "expired",
	AWAITING: "awaiting",
	CHOOSE: "choose",
} as const;
export type TPaymentView = (typeof PAYMENT_VIEW)[keyof typeof PAYMENT_VIEW];

export type TPaymentFlow = {
	view: TPaymentView;
	payment: TPayment | null;
	countdown: TCountdown;
	failed: boolean;
	start: UseMutationResult<TPayment, Error, TPaymentMethod>;
	simulate: UseMutationResult<TWebhookAck, Error, { paymentId: string; outcome: TSimulatedOutcome }>;
	changeMethod: () => void;
	choose: (method: TPaymentMethod) => void;
};

export const paymentView = (booking: TBooking, countdownExpired: boolean, choosing: boolean): TPaymentView =>
	match(booking)
		.when(
			(current) => current.status === BOOKING_STATUS.REFUND_REQUIRED,
			() => PAYMENT_VIEW.REFUND,
		)
		.when(
			(current) =>
				current.status === BOOKING_STATUS.EXPIRED ||
				(countdownExpired && current.status !== BOOKING_STATUS.CONFIRMED),
			() => PAYMENT_VIEW.EXPIRED,
		)
		.when(
			(current) => !choosing && current.payment?.status === PAYMENT_STATUS.PENDING,
			() => PAYMENT_VIEW.AWAITING,
		)
		.otherwise(() => PAYMENT_VIEW.CHOOSE);

export const usePaymentFlow = (booking: TBooking): TPaymentFlow => {
	const start = useStartPayment(booking.code);
	const simulate = useSimulatePayment(booking.code);
	const countdown = useCountdown(booking.expiresAt, HOLD_WINDOW_MS);
	const [choosing, setChoosing] = useState(false);
	useTicketRedirect(booking);
	return {
		view: paymentView(booking, countdown.expired, choosing),
		payment: booking.payment,
		countdown,
		failed: booking.payment?.status === PAYMENT_STATUS.FAILED,
		start,
		simulate,
		changeMethod: () => setChoosing(true),
		choose: (method) => start.mutate(method, { onSuccess: () => setChoosing(false) }),
	};
};
