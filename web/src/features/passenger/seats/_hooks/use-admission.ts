import { type Query, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ADMISSION_STATUS,
	API_PATH,
	ERROR_CODE,
	fillPath,
	type TAdmission,
	type TTripDetail,
} from "@trayek/contracts";
import { match } from "ts-pattern";
import { clearAdmission, readAdmission, saveAdmission, usablePass } from "../../../../lib/admission-session";
import { apiRequest, HTTP_METHOD } from "../../../../lib/api-client";
import { isApiError } from "../../../../lib/api-error";
import { QUERY_KEY, QUERY_STATUS } from "../../../../shared/query-keys";
import { ADMISSION_PHASE, fromStoredPass, phaseOf, type TAdmissionPhase, toStored } from "./admission-logic";
import type { THoldAdmission } from "./use-hold-seats";

const MS_PER_SECOND = 1000;

export type TAdmissionGate = {
	phase: TAdmissionPhase;
	admission: TAdmission | null;
	firstPosition: number;
	accessUntil: number | null;
	hold: THoldAdmission;
	error: Error | null;
	retry: () => void;
};

const enter = (tripId: string, signal: AbortSignal): Promise<TAdmission> =>
	apiRequest<TAdmission>(fillPath(API_PATH.TRIP_ADMISSION, { tripId }), { method: HTTP_METHOD.POST, signal });

const poll = (tripId: string, ticketId: string, signal: AbortSignal): Promise<TAdmission | null> =>
	apiRequest<TAdmission>(fillPath(API_PATH.TRIP_ADMISSION_TICKET, { tripId, ticketId }), { signal }).catch(
		(error: unknown) => {
			if (isApiError(error) && error.code === ERROR_CODE.ADMISSION_TICKET_NOT_FOUND) {
				return null;
			}
			throw error;
		},
	);

export const resolveAdmission = async (tripId: string, signal: AbortSignal): Promise<TAdmission> => {
	const stored = readAdmission(tripId);
	const pass = usablePass(stored, Date.now());
	if (stored !== null && pass !== null) {
		return fromStoredPass(stored, pass);
	}
	const polled = stored === null ? null : await poll(tripId, stored.ticketId, signal);
	const current =
		polled === null || polled.status === ADMISSION_STATUS.EXPIRED ? await enter(tripId, signal) : polled;
	const next = toStored(current, stored);
	match(next)
		.with(null, () => clearAdmission(tripId))
		.otherwise((value) => saveAdmission(tripId, value));
	return current;
};

const pollInterval = (query: Query<TAdmission>): number | false =>
	query.state.data?.status === ADMISSION_STATUS.WAITING
		? query.state.data.pollAfterSeconds * MS_PER_SECOND
		: false;

export const useAdmission = (trip: TTripDetail): TAdmissionGate => {
	const queryClient = useQueryClient();
	const queryKey = [QUERY_KEY.ADMISSION, trip.tripId];
	const query = useQuery({
		queryKey,
		queryFn: ({ signal }): Promise<TAdmission> => resolveAdmission(trip.tripId, signal),
		enabled: trip.queueActive,
		refetchInterval: pollInterval,
		refetchOnWindowFocus: false,
		retry: 1,
	});
	const phase = match({ active: trip.queueActive, status: query.status })
		.with({ active: false }, () => ADMISSION_PHASE.OPEN)
		.with({ status: QUERY_STATUS.PENDING }, () => ADMISSION_PHASE.CHECKING)
		.with({ status: QUERY_STATUS.ERROR }, () => ADMISSION_PHASE.ERROR)
		.otherwise(() => (query.data === undefined ? ADMISSION_PHASE.CHECKING : phaseOf(query.data)));
	const admitted = phase === ADMISSION_PHASE.ADMITTED;
	return {
		phase,
		admission: query.data ?? null,
		firstPosition: readAdmission(trip.tripId)?.firstPosition ?? query.data?.position ?? 0,
		accessUntil: admitted ? (query.data?.passExpiresAt ?? null) : null,
		hold: {
			pass: admitted ? (query.data?.pass ?? null) : null,
			onLost: () => {
				clearAdmission(trip.tripId);
				void queryClient.invalidateQueries({ queryKey });
			},
		},
		error: query.error,
		retry: () => void query.refetch(),
	};
};
