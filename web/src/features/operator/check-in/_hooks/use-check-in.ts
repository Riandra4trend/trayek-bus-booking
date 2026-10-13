import { A } from "@mobily/ts-belt";
import { type UseMutationResult, useMutation, useQueryClient } from "@tanstack/react-query";
import { API_PATH, type TCheckInResponse, type TOperatorTrip } from "@trayek/contracts";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { apiRequest, HTTP_METHOD } from "../../../../lib/api-client";
import { errorMessage } from "../../../../lib/error-copy";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { SEARCH_PARAM } from "../../../../shared/routes";

const RECENT_LIMIT = 6;

export type TScan =
	| { ok: true; at: number; response: TCheckInResponse }
	| { ok: false; at: number; message: string; boardingStop: string | null };

export type TCheckInState = {
	tripId: string;
	stopSeq: number;
	token: string;
	recent: readonly TScan[];
	setTripId: (tripId: string) => void;
	setStopSeq: (seq: number) => void;
	setToken: (token: string) => void;
	submit: () => void;
	mutation: UseMutationResult<TCheckInResponse, Error, void>;
};

const boardingStopOf = (error: unknown): string | null => {
	const details = (error as { details?: { boardingStop?: unknown } } | null)?.details;
	return typeof details?.boardingStop === "string" ? details.boardingStop : null;
};

export const useCheckIn = (trips: readonly TOperatorTrip[]): TCheckInState => {
	const queryClient = useQueryClient();
	const [params] = useSearchParams();
	const [tripId, setTripId] = useState(() => {
		const wanted = params.get(SEARCH_PARAM.TRIP);
		return A.find(trips, (trip) => trip.tripId === wanted)?.tripId ?? A.head(trips)?.tripId ?? "";
	});
	const [stopSeq, setStopSeq] = useState(
		() => Number.parseInt(params.get(SEARCH_PARAM.STOP) ?? "0", 10) || 0,
	);
	const [token, setToken] = useState("");
	const [recent, setRecent] = useState<readonly TScan[]>([]);
	const remember = (scan: TScan): void => setRecent((current) => A.take([scan, ...current], RECENT_LIMIT));
	const mutation = useMutation({
		mutationFn: (): Promise<TCheckInResponse> =>
			apiRequest<TCheckInResponse>(API_PATH.OPERATOR_CHECK_IN, {
				method: HTTP_METHOD.POST,
				body: { token: token.trim(), tripId, stopSeq },
			}),
		onSuccess: (response) => {
			remember({ ok: true, at: Date.now(), response });
			setToken("");
			void queryClient.invalidateQueries({ queryKey: [QUERY_KEY.MANIFEST, tripId] });
		},
		onError: (error) =>
			remember({
				ok: false,
				at: Date.now(),
				message: errorMessage(error),
				boardingStop: boardingStopOf(error),
			}),
	});
	return {
		tripId,
		stopSeq,
		token,
		recent,
		setTripId: (next) => {
			setTripId(next);
			setStopSeq(0);
		},
		setStopSeq,
		setToken,
		submit: () => {
			if (token.trim().length > 0 && tripId.length > 0) {
				mutation.mutate();
			}
		},
		mutation,
	};
};
