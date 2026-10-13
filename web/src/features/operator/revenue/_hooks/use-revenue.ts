import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, type TRevenueSummary } from "@trayek/contracts";
import { apiRequest } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";

export const REVENUE_DAYS = 14;

export const useRevenue = (days: number = REVENUE_DAYS): UseQueryResult<TRevenueSummary> =>
	useQuery({
		queryKey: [QUERY_KEY.REVENUE, days],
		queryFn: ({ signal }): Promise<TRevenueSummary> =>
			apiRequest<TRevenueSummary>(`${API_PATH.OPERATOR_REVENUE}?days=${days}`, { signal }),
	});
