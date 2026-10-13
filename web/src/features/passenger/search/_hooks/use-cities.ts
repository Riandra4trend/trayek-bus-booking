import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { API_PATH, type TCity } from "@trayek/contracts";
import { apiRequest } from "../../../../lib/api-client";
import { QUERY_KEY } from "../../../../shared/query-keys";

type TCitiesResponse = { cities: readonly TCity[] };

export const useCities = (): UseQueryResult<readonly TCity[]> =>
	useQuery({
		queryKey: [QUERY_KEY.CITIES],
		queryFn: async ({ signal }): Promise<readonly TCity[]> =>
			(await apiRequest<TCitiesResponse>(API_PATH.CITIES, { signal })).cities,
		staleTime: 5 * 60_000,
	});
