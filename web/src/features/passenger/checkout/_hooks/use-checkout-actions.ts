import { type UseMutationResult, useMutation, useQueryClient } from "@tanstack/react-query";
import {
	API_PATH,
	BOOKING_STATUS,
	fillPath,
	type TBooking,
	type TPassengersInput,
	type TPayment,
	type TPaymentMethod,
	type TSimulatedOutcome,
	type TWebhookAck,
} from "@trayek/contracts";
import { useNavigate } from "react-router";
import { apiRequest, HTTP_METHOD } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { APP_ROUTE, bookingPath } from "../../../../shared/routes";
import { bookingHeaders } from "./use-booking";

export const useSavePassengers = (code: string): UseMutationResult<TBooking, Error, TPassengersInput> => {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: TPassengersInput): Promise<TBooking> =>
			apiRequest<TBooking>(fillPath(API_PATH.BOOKING_PASSENGERS, { code }), {
				method: HTTP_METHOD.PUT,
				body: input,
				headers: bookingHeaders(code),
			}),
		onSuccess: (booking) => {
			queryClient.setQueryData([QUERY_KEY.BOOKING, code], booking);
			navigate(bookingPath(APP_ROUTE.PAYMENT, code));
		},
	});
};

export const useStartPayment = (code: string): UseMutationResult<TPayment, Error, TPaymentMethod> => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (method: TPaymentMethod): Promise<TPayment> =>
			apiRequest<TPayment>(fillPath(API_PATH.BOOKING_PAYMENTS, { code }), {
				method: HTTP_METHOD.POST,
				body: { method },
				headers: bookingHeaders(code),
			}),
		onSuccess: (payment) => {
			queryClient.setQueryData<TBooking>([QUERY_KEY.BOOKING, code], (current) =>
				current === undefined ? current : { ...current, payment, status: BOOKING_STATUS.PENDING_PAYMENT },
			);
			void queryClient.invalidateQueries({ queryKey: [QUERY_KEY.BOOKING, code] });
		},
	});
};

export const useSimulatePayment = (
	code: string,
): UseMutationResult<TWebhookAck, Error, { paymentId: string; outcome: TSimulatedOutcome }> => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input): Promise<TWebhookAck> =>
			apiRequest<TWebhookAck>(fillPath(API_PATH.DEV_SIMULATE_PAYMENT, { paymentId: input.paymentId }), {
				method: HTTP_METHOD.POST,
				body: { outcome: input.outcome },
			}),
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: [QUERY_KEY.BOOKING, code] });
		},
	});
};
