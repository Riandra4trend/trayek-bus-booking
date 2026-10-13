import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, fillPath, type TTicketsResponse } from "@trayek/contracts";
import { useState } from "react";
import { apiRequest } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { bookingHeaders } from "../../checkout/_hooks/use-booking";

const COPIED_FEEDBACK_MS = 2_000;

export const useTickets = (code: string): UseQueryResult<TTicketsResponse> =>
	useQuery({
		queryKey: [QUERY_KEY.TICKETS, code],
		queryFn: ({ signal }): Promise<TTicketsResponse> =>
			apiRequest<TTicketsResponse>(fillPath(API_PATH.BOOKING_TICKETS, { code }), {
				signal,
				headers: bookingHeaders(code),
			}),
		enabled: code.length > 0,
	});

export type TCopyState = {
	copiedId: string | null;
	copy: (id: string, text: string) => void;
};

export const useCopy = (): TCopyState => {
	const [copiedId, setCopiedId] = useState<string | null>(null);
	return {
		copiedId,
		copy: (id, text) => {
			void navigator.clipboard
				?.writeText(text)
				.then(() => {
					setCopiedId(id);
					window.setTimeout(() => setCopiedId(null), COPIED_FEEDBACK_MS);
				})
				.catch(() => setCopiedId(null));
		},
	};
};
