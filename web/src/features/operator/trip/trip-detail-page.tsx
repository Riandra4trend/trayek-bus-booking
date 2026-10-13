import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { match } from "ts-pattern";
import { ICON, Icon } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { formatLongDay, formatTime } from "../../../lib/format";
import { COMMON_MESSAGE, VEHICLE_CLASS_LABEL } from "../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../messages/operator/message";
import { APP_ROUTE } from "../../../shared/routes";
import { ManifestView } from "./_components/manifest-view";
import { SeatsPanel } from "./_components/seats-panel";
import {
	TRIP_TAB,
	type TTripView,
	useManifest,
	useSeatMatrix,
	useTripView,
} from "./_hooks/use-trip-operations";

type TManifestPanelProps = {
	view: TTripView;
};

const ManifestPanel: FC<TManifestPanelProps> = (props): ReactElement => {
	const manifest = useManifest(props.view.tripId, true);
	return (
		<QueryView query={manifest} loading={<Skeleton className="h-96 w-full rounded-card" />}>
			{(data) => <ManifestView manifest={data} stop={props.view.stop} onStop={props.view.setStop} />}
		</QueryView>
	);
};

const tabClass = (active: boolean): string =>
	`flex min-h-11 items-center gap-2 rounded-field px-4 text-sm font-semibold ${active ? "bg-primary text-cream" : "text-primary hover:bg-primary-soft"}`;

export const TripDetailPage: FC = (): ReactElement => {
	const view = useTripView();
	const matrix = useSeatMatrix(view.tripId);
	return (
		<div className="flex flex-col gap-5">
			<Link
				to={APP_ROUTE.OPERATOR}
				className="flex w-fit items-center gap-1 text-sm font-semibold text-primary"
			>
				<Icon name={ICON.CHEVRON_LEFT} className="h-4 w-4" />
				{OPERATOR_MESSAGE.NAV_TRIPS}
			</Link>
			<QueryView query={matrix} loading={<Skeleton className="h-[32rem] w-full rounded-card" />}>
				{(data) => (
					<>
						<header className="flex flex-wrap items-end justify-between gap-3">
							<div>
								<h1 className="text-2xl font-extrabold text-ink">{data.trip.routeName}</h1>
								<p className="mt-1 text-sm text-ink-muted">
									{formatLongDay(data.trip.departsAt)} {COMMON_MESSAGE.SEPARATOR}{" "}
									{formatTime(data.trip.departsAt)} {COMMON_MESSAGE.WIB} {COMMON_MESSAGE.SEPARATOR}{" "}
									{data.trip.vehicleCode} {COMMON_MESSAGE.SEPARATOR}{" "}
									{VEHICLE_CLASS_LABEL[data.trip.vehicleClass]}
								</p>
							</div>
							<div role="tablist" className="flex gap-1 rounded-card bg-surface p-1 shadow-card">
								<button
									type="button"
									role="tab"
									aria-selected={view.tab === TRIP_TAB.SEATS}
									className={tabClass(view.tab === TRIP_TAB.SEATS)}
									onClick={() => view.setTab(TRIP_TAB.SEATS)}
								>
									<Icon name={ICON.BUS} className="h-4 w-4" />
									{OPERATOR_MESSAGE.SEATS_TAB}
								</button>
								<button
									type="button"
									role="tab"
									aria-selected={view.tab === TRIP_TAB.MANIFEST}
									className={tabClass(view.tab === TRIP_TAB.MANIFEST)}
									onClick={() => view.setTab(TRIP_TAB.MANIFEST)}
								>
									<Icon name={ICON.LIST} className="h-4 w-4" />
									{OPERATOR_MESSAGE.MANIFEST_TAB}
								</button>
							</div>
						</header>
						{match(view.tab)
							.with(TRIP_TAB.SEATS, () => <SeatsPanel matrix={data} view={view} />)
							.with(TRIP_TAB.MANIFEST, () => <ManifestPanel view={view} />)
							.exhaustive()}
					</>
				)}
			</QueryView>
		</div>
	);
};
