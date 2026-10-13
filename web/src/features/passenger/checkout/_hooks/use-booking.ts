import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, BOOKING_STATUS, fillPath, HEADER, type TBooking } from "@trayek/contracts";
import { useParams } from "react-router";
import { apiRequest } from "../../../../lib/api-client";
import { readBookingToken } from "../../../../lib/booking-session";
import { QUERY_KEY } from "../../../../shared/query-keys";

const PAYMENT_POLL_MS = 2_000;

export const useBookingCode = (): string => (useParams().code ?? "").toUpperCase();

export const bookingHeaders = (code: string): Record<string, string> => ({
	[HEADER.BOOKING_TOKEN]: readBookingToken(code) ?? "",
});

export const useBooking = (code: string, pollWhilePending = false): UseQueryResult<TBooking> =>
	useQuery({
		queryKey: [QUERY_KEY.BOOKING, code],
		queryFn: ({ signal }): Promise<TBooking> =>
			apiRequest<TBooking>(fillPath(API_PATH.BOOKING, { code }), { signal, headers: bookingHeaders(code) }),
		enabled: code.length > 0,
		refetchInterval: (query) =>
			pollWhilePending && query.state.data?.status === BOOKING_STATUS.PENDING_PAYMENT
				? PAYMENT_POLL_MS
				: false,
	});
