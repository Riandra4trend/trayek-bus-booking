import { A } from "@mobily/ts-belt";
import type { TOperatorTrip } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { match } from "ts-pattern";
import { BADGE_TONE, Badge, type TBadgeTone } from "../../../../components/badge";
import { ICON, Icon } from "../../../../components/icon";
import { formatRupiah, formatTime } from "../../../../lib/format";
import { VEHICLE_CLASS_LABEL } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import { operatorTripPath } from "../../../../shared/routes";
import { LIVE_STATUS, LIVE_STATUS_LABEL, liveStatus, type TLiveStatus } from "../_hooks/use-operator-trips";
import { LegLoadBars } from "./leg-load-bars";

const statusTone = (status: TLiveStatus): TBadgeTone =>
	match(status)
		.with(LIVE_STATUS.SCHEDULED, () => BADGE_TONE.PRIMARY)
		.with(LIVE_STATUS.EN_ROUTE, () => BADGE_TONE.CTA)
		.with(LIVE_STATUS.COMPLETED, () => BADGE_TONE.NEUTRAL)
		.exhaustive();

const HEADERS: readonly string[] = [
	OPERATOR_MESSAGE.COL_DEPARTURE,
	OPERATOR_MESSAGE.COL_ROUTE,
	OPERATOR_MESSAGE.COL_VEHICLE,
	OPERATOR_MESSAGE.COL_LEGS,
	OPERATOR_MESSAGE.COL_LOAD,
	OPERATOR_MESSAGE.COL_PASSENGERS,
	OPERATOR_MESSAGE.COL_REVENUE,
	OPERATOR_MESSAGE.COL_STATUS,
	"",
];

type TTripTableProps = {
	trips: readonly TOperatorTrip[];
	now: number;
};

export const TripTable: FC<TTripTableProps> = (props): ReactElement => (
	<div className="relative overflow-x-auto rounded-card border border-line bg-surface shadow-card">
		<table className="w-full min-w-[56rem] text-left text-sm">
			<thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-ink-muted">
				<tr>
					{A.mapWithIndex(HEADERS, (index, header) => (
						<th key={`${header}-${index}`} scope="col" className="px-4 py-3 font-semibold">
							{header}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{A.map(props.trips, (trip) => {
					const status = liveStatus(trip, props.now);
					return (
						<tr key={trip.tripId} className="border-b border-line/70 last:border-0 hover:bg-cream/50">
							<td className="tabular px-4 py-3 text-base font-extrabold">{formatTime(trip.departsAt)}</td>
							<td className="px-4 py-3">
								<p className="font-semibold text-ink">{trip.routeName}</p>
								<p className="text-xs text-ink-muted">{trip.routeCode}</p>
							</td>
							<td className="px-4 py-3">
								<p className="font-semibold">{trip.vehicleCode}</p>
								<p className="whitespace-nowrap text-xs text-ink-muted">
									{VEHICLE_CLASS_LABEL[trip.vehicleClass]}
								</p>
							</td>
							<td className="px-4 py-3">
								<LegLoadBars legs={trip.legs} />
							</td>
							<td className="tabular px-4 py-3 font-bold">{trip.loadFactorPercent}%</td>
							<td className="tabular px-4 py-3">
								{trip.boarded}/{trip.tickets}
							</td>
							<td className="tabular px-4 py-3 font-semibold">{formatRupiah(trip.revenue)}</td>
							<td className="px-4 py-3">
								<Badge tone={statusTone(status)}>{LIVE_STATUS_LABEL[status]}</Badge>
							</td>
							<td className="px-4 py-3 text-right">
								<Link
									to={operatorTripPath(trip.tripId)}
									className="inline-flex min-h-11 items-center gap-1 rounded-field px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
								>
									{OPERATOR_MESSAGE.OPEN}
									<Icon name={ICON.CHEVRON_RIGHT} className="h-4 w-4" />
								</Link>
							</td>
						</tr>
					);
				})}
			</tbody>
		</table>
	</div>
);
