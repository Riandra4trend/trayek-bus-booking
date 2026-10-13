import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactElement, ReactNode } from "react";
import { match, P } from "ts-pattern";
import { QUERY_STATUS } from "../shared/query-keys";
import { ErrorState } from "./error-state";

type TQueryViewProps<T> = {
	query: UseQueryResult<T>;
	loading: ReactNode;
	children: (data: T) => ReactNode;
};

export const QueryView = <T,>(props: TQueryViewProps<T>): ReactElement => (
	<>
		{match(props.query)
			.with({ status: QUERY_STATUS.PENDING }, () => props.loading)
			.with({ status: QUERY_STATUS.ERROR }, (query) => (
				<ErrorState error={query.error} onRetry={() => void query.refetch()} />
			))
			.with({ status: QUERY_STATUS.SUCCESS, data: P.select() }, (data) => props.children(data as T))
			.exhaustive()}
	</>
);
