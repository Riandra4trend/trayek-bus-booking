import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Link, useNavigate } from "react-router";
import { EmptyState } from "../../../components/empty-state";
import { ICON, Icon } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { formatDay, wibDateToEpoch } from "../../../lib/format";
import { COMMON_MESSAGE } from "../../../messages/common/message";
import { SEARCH_MESSAGE } from "../../../messages/search/message";
import { APP_ROUTE, resultsPath } from "../../../shared/routes";
import { DateStrip } from "../search/_components/date-strip";
import { useDateOptions } from "../search/_hooks/use-date-options";
import { TripCard } from "./_components/trip-card";
import { useResultsParams, useSearchResults } from "./_hooks/use-search-results";

const ResultsSkeleton: FC = (): ReactElement => (
	<div className="flex flex-col gap-3">
		{A.map([0, 1, 2], (index) => (
			<Skeleton key={index} className="h-44 w-full rounded-card" />
		))}
	</div>
);

export const ResultsPage: FC = (): ReactElement => {
	const params = useResultsParams();
	const results = useSearchResults(params);
	const dates = useDateOptions();
	const navigate = useNavigate();
	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-5">
			<div className="flex items-center gap-3">
				<Link
					to={APP_ROUTE.HOME}
					aria-label={COMMON_MESSAGE.BACK}
					className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-primary"
				>
					<Icon name={ICON.CHEVRON_LEFT} />
				</Link>
				<div className="min-w-0">
					<h1 className="truncate text-lg font-extrabold text-ink">
						{results.data?.from.name ?? params.from} {COMMON_MESSAGE.ARROW}{" "}
						{results.data?.to.name ?? params.to}
					</h1>
					<p className="text-sm text-ink-muted">
						{formatDay(wibDateToEpoch(params.date))} {COMMON_MESSAGE.SEPARATOR} {params.pax}{" "}
						{SEARCH_MESSAGE.PASSENGER_UNIT}
					</p>
				</div>
			</div>
			<DateStrip
				label={SEARCH_MESSAGE.DATE}
				options={dates}
				value={params.date}
				onChange={(date) => navigate(resultsPath({ ...params, date }), { replace: true })}
			/>
			<QueryView query={results} loading={<ResultsSkeleton />}>
				{(data) =>
					A.isEmpty(data.trips) ? (
						<EmptyState
							icon={ICON.CALENDAR}
							title={SEARCH_MESSAGE.EMPTY_TITLE}
							body={SEARCH_MESSAGE.EMPTY_BODY}
						/>
					) : (
						<section className="flex flex-col gap-3">
							<p className="text-sm font-semibold text-ink-muted">
								{A.length(data.trips)} {SEARCH_MESSAGE.RESULTS_COUNT} {COMMON_MESSAGE.SEPARATOR}{" "}
								{SEARCH_MESSAGE.SEGMENT_NOTE}
							</p>
							{A.map(data.trips, (trip) => (
								<TripCard key={trip.tripId} trip={trip} pax={params.pax} />
							))}
						</section>
					)
				}
			</QueryView>
		</div>
	);
};
