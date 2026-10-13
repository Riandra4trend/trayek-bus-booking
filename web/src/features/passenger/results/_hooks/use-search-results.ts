import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, type TSearchResponse } from "@trayek/contracts";
import { useSearchParams } from "react-router";
import { apiRequest } from "../../../../lib/api-client";
import { wibDate } from "../../../../lib/format";
import { QUERY_KEY } from "../../../../shared/query-keys";
import { SEARCH_PARAM, type TSearchParams } from "../../../../shared/routes";
import { DEFAULT_SEARCH } from "../../search/_constants/popular-routes";

export const useResultsParams = (): TSearchParams => {
	const [params] = useSearchParams();
	return {
		from: params.get(SEARCH_PARAM.FROM) ?? DEFAULT_SEARCH.FROM,
		to: params.get(SEARCH_PARAM.TO) ?? DEFAULT_SEARCH.TO,
		date: params.get(SEARCH_PARAM.DATE) ?? wibDate(Date.now()),
		pax: Number.parseInt(params.get(SEARCH_PARAM.PAX) ?? "1", 10) || DEFAULT_SEARCH.PAX,
	};
};

export const useSearchResults = (params: TSearchParams): UseQueryResult<TSearchResponse> =>
	useQuery({
		queryKey: [QUERY_KEY.SEARCH, params],
		queryFn: ({ signal }): Promise<TSearchResponse> =>
			apiRequest<TSearchResponse>(
				`${API_PATH.SEARCH}?${new URLSearchParams({
					from: params.from,
					to: params.to,
					date: params.date,
					pax: String(params.pax),
				}).toString()}`,
				{ signal },
			),
		refetchInterval: 30_000,
	});
