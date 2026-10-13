import { A } from "@mobily/ts-belt";
import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, type TOperatorTrip, type TOperatorTripsResponse } from "@trayek/contracts";
import { useSearchParams } from "react-router";
import { match } from "ts-pattern";
import { apiRequest } from "../../../../lib/api-client";
import { wibDate } from "../../../../lib/format";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { SEARCH_PARAM } from "../../../../shared/routes";

const TRIPS_REFRESH_MS = 15_000;

export const LIVE_STATUS = {
	SCHEDULED: "scheduled",
	EN_ROUTE: "en_route",
	COMPLETED: "completed",
} as const;
export type TLiveStatus = (typeof LIVE_STATUS)[keyof typeof LIVE_STATUS];

export const liveStatus = (trip: TOperatorTrip, now: number): TLiveStatus =>
	match(now)
		.when(
			(time) => time < trip.departsAt,
			() => LIVE_STATUS.SCHEDULED,
		)
		.when(
			(time) => time < trip.arrivesAt,
			() => LIVE_STATUS.EN_ROUTE,
		)
		.otherwise(() => LIVE_STATUS.COMPLETED);

export const LIVE_STATUS_LABEL: Record<TLiveStatus, string> = {
	[LIVE_STATUS.SCHEDULED]: OPERATOR_MESSAGE.STATUS_SCHEDULED,
	[LIVE_STATUS.EN_ROUTE]: OPERATOR_MESSAGE.STATUS_EN_ROUTE,
	[LIVE_STATUS.COMPLETED]: OPERATOR_MESSAGE.STATUS_COMPLETED,
};

export type TTripTotals = {
	trips: number;
	revenue: number;
	tickets: number;
	boarded: number;
	loadPercent: number;
};

export const tripTotals = (trips: readonly TOperatorTrip[]): TTripTotals => {
	const sum = (pick: (trip: TOperatorTrip) => number): number =>
		A.reduce(trips, 0, (total, trip) => total + pick(trip));
	const seatLegs = sum((trip) => trip.seatsTotal * A.length(trip.legs));
	const sold = sum((trip) => A.reduce(trip.legs, 0, (total, leg) => total + leg.sold));
	return {
		trips: A.length(trips),
		revenue: sum((trip) => trip.revenue),
		tickets: sum((trip) => trip.tickets),
		boarded: sum((trip) => trip.boarded),
		loadPercent: seatLegs === 0 ? 0 : Math.round((sold / seatLegs) * 100),
	};
};

export const useOperatorDate = (): readonly [string, (date: string) => void] => {
	const [params, setParams] = useSearchParams();
	const date = params.get(SEARCH_PARAM.DATE) ?? wibDate(Date.now());
	return [date, (next: string) => setParams({ [SEARCH_PARAM.DATE]: next }, { replace: true })] as const;
};

export const useOperatorTrips = (date: string): UseQueryResult<TOperatorTripsResponse> =>
	useQuery({
		queryKey: [QUERY_KEY.OPERATOR_TRIPS, date],
		queryFn: ({ signal }): Promise<TOperatorTripsResponse> =>
			apiRequest<TOperatorTripsResponse>(`${API_PATH.OPERATOR_TRIPS}?date=${date}`, { signal }),
		refetchInterval: TRIPS_REFRESH_MS,
	});
