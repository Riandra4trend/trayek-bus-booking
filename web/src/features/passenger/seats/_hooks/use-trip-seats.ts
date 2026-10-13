import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, fillPath, type TSeatMap, type TTripDetail } from "@trayek/contracts";
import { useParams, useSearchParams } from "react-router";
import { apiRequest } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { SEARCH_PARAM } from "../../../../shared/routes";

const SEAT_REFRESH_MS = 10_000;

export type TSegmentParams = {
	tripId: string;
	fromSeq: number;
	toSeq: number;
	pax: number;
};

const intParam = (value: string | null, fallback: number): number => {
	const parsed = Number.parseInt(value ?? "", 10);
	return Number.isFinite(parsed) ? parsed : fallback;
};

export const useSegmentParams = (): TSegmentParams => {
	const params = useParams();
	const [search] = useSearchParams();
	return {
		tripId: params.tripId ?? "",
		fromSeq: intParam(search.get(SEARCH_PARAM.FROM_SEQ), 0),
		toSeq: intParam(search.get(SEARCH_PARAM.TO_SEQ), 1),
		pax: intParam(search.get(SEARCH_PARAM.PAX), 1),
	};
};

export const useTrip = (tripId: string): UseQueryResult<TTripDetail> =>
	useQuery({
		queryKey: [QUERY_KEY.TRIP, tripId],
		queryFn: ({ signal }): Promise<TTripDetail> =>
			apiRequest<TTripDetail>(fillPath(API_PATH.TRIP, { tripId }), { signal }),
		enabled: tripId.length > 0,
	});

export const useSeatMap = (segment: TSegmentParams): UseQueryResult<TSeatMap> =>
	useQuery({
		queryKey: [QUERY_KEY.SEATS, segment.tripId, segment.fromSeq, segment.toSeq],
		queryFn: ({ signal }): Promise<TSeatMap> =>
			apiRequest<TSeatMap>(
				`${fillPath(API_PATH.TRIP_SEATS, { tripId: segment.tripId })}?from=${segment.fromSeq}&to=${segment.toSeq}`,
				{ signal },
			),
		enabled: segment.tripId.length > 0,
		refetchInterval: SEAT_REFRESH_MS,
	});
