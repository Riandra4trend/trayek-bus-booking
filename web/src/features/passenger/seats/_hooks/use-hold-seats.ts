import { D } from "@mobily/ts-belt";
import { type UseMutationResult, useMutation, useQueryClient } from "@tanstack/react-query";
import { API_PATH, ERROR_CODE, fillPath, HEADER, SALES_CHANNEL, type THoldCreated } from "@trayek/contracts";
import { useNavigate } from "react-router";
import { apiRequest, HTTP_METHOD } from "../../../../lib/api-client";
import { isApiError } from "../../../../lib/api-error";
import { saveBookingToken } from "../../../../lib/booking-session";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { APP_ROUTE, bookingPath } from "../../../../shared/routes";
import type { TSegmentParams } from "./use-trip-seats";

export type THoldAdmission = {
	pass: string | null;
	onLost: () => void;
};

export const admissionHeaders = (pass: string | null): Record<string, string> =>
	pass === null ? D.makeEmpty<Record<string, string>>() : { [HEADER.ADMISSION_PASS]: pass };

export const useHoldSeats = (
	segment: TSegmentParams,
	admission: THoldAdmission,
): UseMutationResult<THoldCreated, Error, readonly string[]> => {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (seats: readonly string[]): Promise<THoldCreated> =>
			apiRequest<THoldCreated>(fillPath(API_PATH.TRIP_HOLDS, { tripId: segment.tripId }), {
				method: HTTP_METHOD.POST,
				headers: admissionHeaders(admission.pass),
				body: { fromSeq: segment.fromSeq, toSeq: segment.toSeq, seats, channel: SALES_CHANNEL.WEB },
			}),
		onSuccess: (created) => {
			saveBookingToken(created.booking.code, created.accessToken);
			queryClient.setQueryData([QUERY_KEY.BOOKING, created.booking.code], created.booking);
			navigate(bookingPath(APP_ROUTE.PASSENGERS, created.booking.code));
		},
		onError: (error) => {
			if (isApiError(error) && error.code === ERROR_CODE.ADMISSION_REQUIRED) {
				admission.onLost();
			}
			void queryClient.invalidateQueries({ queryKey: [QUERY_KEY.SEATS, segment.tripId] });
		},
	});
};
