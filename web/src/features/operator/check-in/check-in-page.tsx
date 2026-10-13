import { A } from "@mobily/ts-belt";
import type { TOperatorTrip } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { DateField } from "../../../components/date-field";
import { EmptyState } from "../../../components/empty-state";
import { ICON } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { OPERATOR_MESSAGE } from "../../../messages/operator/message";
import { useOperatorDate, useOperatorTrips } from "../trips/_hooks/use-operator-trips";
import { ScanForm } from "./_components/scan-form";
import { ScanResult } from "./_components/scan-result";
import { useCheckIn } from "./_hooks/use-check-in";

type TCheckInDeskProps = {
	trips: readonly TOperatorTrip[];
};

const CheckInDesk: FC<TCheckInDeskProps> = (props): ReactElement => {
	const state = useCheckIn(props.trips);
	const latest = A.head(state.recent);
	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
			<div className="flex flex-col gap-4">
				<ScanForm trips={props.trips} state={state} />
				{latest === undefined || latest === null ? null : <ScanResult scan={latest} large />}
			</div>
			<section className="flex flex-col gap-3">
				<h2 className="text-sm font-bold text-ink">{OPERATOR_MESSAGE.RECENT}</h2>
				{A.isEmpty(state.recent) ? (
					<EmptyState icon={ICON.SCAN} title={OPERATOR_MESSAGE.NO_SCANS} />
				) : (
					<ul className="flex flex-col gap-2">
						{A.mapWithIndex(state.recent, (index, scan) => (
							<li key={`${scan.at}-${index}`}>
								<ScanResult scan={scan} large={false} />
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
};

export const CheckInPage: FC = (): ReactElement => {
	const [date, setDate] = useOperatorDate();
	const trips = useOperatorTrips(date);
	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-2xl font-extrabold text-ink">{OPERATOR_MESSAGE.CHECK_IN_TITLE}</h1>
					<p className="mt-1 max-w-2xl text-sm text-ink-muted">{OPERATOR_MESSAGE.CHECK_IN_SUBTITLE}</p>
				</div>
				<DateField label={OPERATOR_MESSAGE.DATE} value={date} onChange={setDate} />
			</header>
			<QueryView query={trips} loading={<Skeleton className="h-80 w-full rounded-card" />}>
				{(data) =>
					A.isEmpty(data.trips) ? (
						<EmptyState icon={ICON.CALENDAR} title={OPERATOR_MESSAGE.EMPTY_TRIPS} />
					) : (
						<CheckInDesk key={date} trips={data.trips} />
					)
				}
			</QueryView>
		</div>
	);
};
