import { A } from "@mobily/ts-belt";
import type { TRevenueBreakdown, TSalesChannel } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Card } from "../../../components/card";
import { ICON } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { StatCard } from "../../../components/stat-card";
import { formatLongDay, formatNumber, formatRupiah, wibDateToEpoch } from "../../../lib/format";
import { COMMON_MESSAGE } from "../../../messages/common/message";
import { CHANNEL_LABEL, METHOD_LABEL, OPERATOR_MESSAGE } from "../../../messages/operator/message";
import { BreakdownCard } from "./_components/breakdown-card";
import { DailyRevenueChart } from "./_components/daily-revenue-chart";
import { useRevenue } from "./_hooks/use-revenue";

const routeLabel = (item: TRevenueBreakdown): string => item.label;
const methodLabel = (item: TRevenueBreakdown): string => METHOD_LABEL[item.key] ?? item.label;
const channelLabel = (item: TRevenueBreakdown): string =>
	CHANNEL_LABEL[item.key as TSalesChannel] ?? item.label;

const RevenueSkeleton: FC = (): ReactElement => (
	<div className="flex flex-col gap-4">
		<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
			{A.map([0, 1, 2, 3], (index) => (
				<Skeleton key={index} className="h-24 w-full rounded-card" />
			))}
		</div>
		<Skeleton className="h-64 w-full rounded-card" />
	</div>
);

export const RevenuePage: FC = (): ReactElement => {
	const revenue = useRevenue();
	return (
		<div className="flex flex-col gap-6">
			<header>
				<h1 className="text-2xl font-extrabold text-ink">{OPERATOR_MESSAGE.REVENUE_TITLE}</h1>
				<p className="mt-1 text-sm text-ink-muted">{OPERATOR_MESSAGE.REVENUE_SUBTITLE}</p>
			</header>
			<QueryView query={revenue} loading={<RevenueSkeleton />}>
				{(data) => (
					<div className="flex flex-col gap-5">
						<p className="text-xs font-semibold text-ink-muted">
							{formatLongDay(wibDateToEpoch(data.fromDate))} {COMMON_MESSAGE.ARROW}{" "}
							{formatLongDay(wibDateToEpoch(data.toDate))}
						</p>
						<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
							<StatCard
								icon={ICON.BANK}
								label={OPERATOR_MESSAGE.KPI_REVENUE}
								value={formatRupiah(data.revenue)}
							/>
							<StatCard
								icon={ICON.TICKET}
								label={OPERATOR_MESSAGE.KPI_TICKETS}
								value={formatNumber(data.tickets)}
								hint={`${OPERATOR_MESSAGE.KPI_AVERAGE} ${formatRupiah(data.averageFare)}`}
							/>
							<StatCard
								icon={ICON.CHART}
								label={OPERATOR_MESSAGE.KPI_LOAD}
								value={`${data.loadFactorPercent}%`}
								hint={`${formatNumber(data.seatLegsSold)} ${OPERATOR_MESSAGE.LOAD_OF} ${formatNumber(data.seatLegsCapacity)} ${OPERATOR_MESSAGE.SEAT_LEGS}`}
							/>
							<StatCard
								icon={ICON.ROUTE}
								label={OPERATOR_MESSAGE.KPI_RESOLD}
								value={formatNumber(data.resoldSeatLegs)}
								hint={OPERATOR_MESSAGE.KPI_RESOLD_HINT}
							/>
						</div>
						<Card className="p-4 sm:p-5">
							<DailyRevenueChart days={data.days} />
						</Card>
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
							<BreakdownCard title={OPERATOR_MESSAGE.BY_ROUTE} items={data.byRoute} labelOf={routeLabel} />
							<BreakdownCard title={OPERATOR_MESSAGE.BY_METHOD} items={data.byMethod} labelOf={methodLabel} />
							<BreakdownCard
								title={OPERATOR_MESSAGE.BY_CHANNEL}
								items={data.byChannel}
								labelOf={channelLabel}
							/>
						</div>
					</div>
				)}
			</QueryView>
		</div>
	);
};
