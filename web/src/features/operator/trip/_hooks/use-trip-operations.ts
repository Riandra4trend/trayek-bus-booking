import { A, D } from "@mobily/ts-belt";
import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import {
	API_PATH,
	fillPath,
	SEAT_STATE,
	type TManifest,
	type TMatrixRow,
	type TSeatMatrix,
	type TSeatState,
} from "@trayek/contracts";
import { useParams, useSearchParams } from "react-router";
import { apiRequest } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { SEARCH_PARAM } from "../../../../shared/routes";

const LIVE_REFRESH_MS = 10_000;

export const TRIP_TAB = {
	SEATS: "kursi",
	MANIFEST: "manifes",
} as const;
export type TTripTab = (typeof TRIP_TAB)[keyof typeof TRIP_TAB];

export type TTripView = {
	tripId: string;
	tab: TTripTab;
	leg: number;
	stop: number | null;
	seat: string | null;
	setTab: (tab: TTripTab) => void;
	setLeg: (leg: number) => void;
	setStop: (stop: number | null) => void;
	setSeat: (seat: string | null) => void;
};

const withParam = (current: URLSearchParams, key: string, value: string | null): URLSearchParams => {
	const others = A.filter([...current.entries()], ([name]) => name !== key);
	return new URLSearchParams(value === null ? [...others] : [...others, [key, value]]);
};

const parsedStop = (raw: string | null): number | null => {
	const stop = raw === null ? Number.NaN : Number.parseInt(raw, 10);
	return Number.isNaN(stop) ? null : stop;
};

export const useTripView = (): TTripView => {
	const tripId = useParams().tripId ?? "";
	const [params, setParams] = useSearchParams();
	const update = (key: string, value: string | null): void =>
		setParams((current) => withParam(current, key, value), { replace: true });
	return {
		tripId,
		tab: params.get(SEARCH_PARAM.TAB) === TRIP_TAB.MANIFEST ? TRIP_TAB.MANIFEST : TRIP_TAB.SEATS,
		leg: Number.parseInt(params.get(SEARCH_PARAM.LEG) ?? "0", 10) || 0,
		stop: parsedStop(params.get(SEARCH_PARAM.STOP)),
		seat: params.get(SEARCH_PARAM.SEAT),
		setTab: (next) => update(SEARCH_PARAM.TAB, next),
		setLeg: (next) => update(SEARCH_PARAM.LEG, String(next)),
		setStop: (next) => update(SEARCH_PARAM.STOP, next === null ? null : String(next)),
		setSeat: (next) => update(SEARCH_PARAM.SEAT, next),
	};
};

export const useSeatMatrix = (tripId: string): UseQueryResult<TSeatMatrix> =>
	useQuery({
		queryKey: [QUERY_KEY.SEAT_MATRIX, tripId],
		queryFn: ({ signal }): Promise<TSeatMatrix> =>
			apiRequest<TSeatMatrix>(fillPath(API_PATH.OPERATOR_TRIP_MATRIX, { tripId }), { signal }),
		enabled: tripId.length > 0,
		refetchInterval: LIVE_REFRESH_MS,
	});

export const useManifest = (tripId: string, enabled: boolean): UseQueryResult<TManifest> =>
	useQuery({
		queryKey: [QUERY_KEY.MANIFEST, tripId],
		queryFn: ({ signal }): Promise<TManifest> =>
			apiRequest<TManifest>(fillPath(API_PATH.OPERATOR_TRIP_MANIFEST, { tripId }), { signal }),
		enabled: enabled && tripId.length > 0,
		refetchInterval: LIVE_REFRESH_MS,
	});

export const legStates = (matrix: TSeatMatrix, leg: number): Record<string, TSeatState> =>
	D.fromPairs(
		A.filterMap(matrix.rows, (row) => {
			const cell = A.get(row.cells, leg);
			return cell === undefined || cell === null ? undefined : ([row.label, cell.state] as const);
		}),
	);

export const legCodes = (matrix: TSeatMatrix, leg: number): Record<string, string | null> =>
	D.fromPairs(A.map(matrix.rows, (row) => [row.label, A.get(row.cells, leg)?.bookingCode ?? null] as const));

export const rowFor = (matrix: TSeatMatrix, seat: string | null): TMatrixRow | null =>
	seat === null ? null : (A.find(matrix.rows, (row) => row.label === seat) ?? null);

export const isBlockedRow = (row: TMatrixRow): boolean =>
	A.every(row.cells, (cell) => cell.state === SEAT_STATE.BLOCKED);

export const isOccupiedRow = (row: TMatrixRow): boolean =>
	A.some(row.cells, (cell) => cell.state === SEAT_STATE.SOLD || cell.state === SEAT_STATE.HELD);
