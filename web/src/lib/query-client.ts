import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "./api-error";

const CLIENT_ERROR_FLOOR = 400;
const SERVER_ERROR_FLOOR = 500;
const MAX_RETRIES = 2;

const shouldRetry = (failureCount: number, error: unknown): boolean => {
	const permanent =
		isApiError(error) && error.status >= CLIENT_ERROR_FLOOR && error.status < SERVER_ERROR_FLOOR;
	return !permanent && failureCount < MAX_RETRIES;
};

export const createQueryClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { retry: shouldRetry, staleTime: 15_000, refetchOnWindowFocus: false },
			mutations: { retry: false },
		},
	});
