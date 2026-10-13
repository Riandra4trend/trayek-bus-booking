import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { DateField } from "../../../components/date-field";
import { EmptyState } from "../../../components/empty-state";
import { ICON } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { StatCard } from "../../../components/stat-card";
import { formatNumber, formatRupiah } from "../../../lib/format";
import { OPERATOR_MESSAGE } from "../../../messages/operator/message";
import { TripTable } from "./_components/trip-table";
import { tripTotals, useOperatorDate, useOperatorTrips } from "./_hooks/use-operator-trips";

const TripsSkeleton: FC = (): ReactElement => (
	<div className="flex flex-col gap-4">
		<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
			{A.map([0, 1, 2, 3], (index) => (
				<Skeleton key={index} className="h-24 w-full rounded-card" />
			))}
		</div>
		<Skeleton className="h-96 w-full rounded-card" />
	</div>
);

export const TripsPage: FC = (): ReactElement => {
	const [date, setDate] = useOperatorDate();
	const trips = useOperatorTrips(date);
	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-2xl font-extrabold text-ink">{OPERATOR_MESSAGE.TRIPS_TITLE}</h1>
					<p className="mt-1 text-sm text-ink-muted">{OPERATOR_MESSAGE.TRIPS_SUBTITLE}</p>
				</div>
				<DateField label={OPERATOR_MESSAGE.DATE} value={date} onChange={setDate} />
			</header>
			<QueryView query={trips} loading={<TripsSkeleton />}>
				{(data) => {
					const totals = tripTotals(data.trips);
					return A.isEmpty(data.trips) ? (
						<EmptyState icon={ICON.CALENDAR} title={OPERATOR_MESSAGE.EMPTY_TRIPS} />
					) : (
						<div className="flex flex-col gap-5">
							<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
								<StatCard
									icon={ICON.BUS}
									label={OPERATOR_MESSAGE.KPI_TRIPS}
									value={formatNumber(totals.trips)}
								/>
								<StatCard
									icon={ICON.CHART}
									label={OPERATOR_MESSAGE.KPI_LOAD}
									value={`${totals.loadPercent}%`}
								/>
								<StatCard
									icon={ICON.USERS}
									label={OPERATOR_MESSAGE.KPI_BOARDED}
									value={`${formatNumber(totals.boarded)} / ${formatNumber(totals.tickets)}`}
								/>
								<StatCard
									icon={ICON.BANK}
									label={OPERATOR_MESSAGE.KPI_REVENUE}
									value={formatRupiah(totals.revenue)}
								/>
							</div>
							<TripTable trips={data.trips} now={Date.now()} />
						</div>
					);
				}}
			</QueryView>
		</div>
	);
};
