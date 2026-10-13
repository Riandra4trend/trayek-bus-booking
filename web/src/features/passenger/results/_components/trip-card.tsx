import { FARE_RULE, type TSearchResult } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { match } from "ts-pattern";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { BUTTON_SIZE, BUTTON_VARIANT, buttonClass } from "../../../../components/button";
import { ICON, Icon } from "../../../../components/icon";
import { formatDuration, formatRupiah, formatTime } from "../../../../lib/format";
import { ADMISSION_MESSAGE } from "../../../../messages/admission/message";
import { COMMON_MESSAGE, VEHICLE_CLASS_LABEL } from "../../../../messages/common/message";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";
import { tripPath } from "../../../../shared/routes";

const FEW_SEATS = 5;

type TTripCardProps = {
	trip: TSearchResult;
	pax: number;
};

type TFareBadgeProps = {
	trip: TSearchResult;
};

const FareBadge: FC<TFareBadgeProps> = (props): ReactElement | null =>
	match(props.trip.fare.rule)
		.with(FARE_RULE.BUSY, () => <Badge tone={BADGE_TONE.WARNING}>{SEARCH_MESSAGE.FARE_BUSY}</Badge>)
		.with(FARE_RULE.NEAR_FULL, () => <Badge tone={BADGE_TONE.DANGER}>{SEARCH_MESSAGE.FARE_NEAR_FULL}</Badge>)
		.with(FARE_RULE.STANDARD, () => null)
		.exhaustive();

export const TripCard: FC<TTripCardProps> = (props): ReactElement => {
	const trip = props.trip;
	const soldOut = trip.seatsAvailable < props.pax;
	return (
		<article className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
			<header className="flex flex-wrap items-center justify-between gap-2">
				<p className="text-sm font-semibold text-ink-muted">{trip.routeName}</p>
				<span className="flex flex-wrap gap-1.5">
					<Badge tone={BADGE_TONE.PRIMARY}>{VEHICLE_CLASS_LABEL[trip.vehicleClass]}</Badge>
					<FareBadge trip={trip} />
					{trip.fare.weekendUplift ? <Badge>{SEARCH_MESSAGE.FARE_WEEKEND}</Badge> : null}
					{trip.queueActive ? (
						<Badge tone={BADGE_TONE.CTA}>
							<Icon name={ICON.USERS} className="h-3.5 w-3.5" />
							{ADMISSION_MESSAGE.BADGE}
						</Badge>
					) : null}
				</span>
			</header>
			<div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
				<div>
					<p className="tabular text-2xl font-extrabold text-ink">{formatTime(trip.from.at)}</p>
					<p className="text-sm text-ink-muted">{trip.from.stopName}</p>
				</div>
				<div className="flex flex-col items-center text-xs text-ink-muted">
					<span className="tabular font-semibold">{formatDuration(trip.durationMinutes)}</span>
					<span className="my-1 flex w-16 items-center">
						<span className="h-2 w-2 rounded-full bg-primary" />
						<span className="h-0.5 flex-1 bg-primary-line" />
						<span className="h-2 w-2 rounded-full border-2 border-primary" />
					</span>
					<span>
						{trip.stopsBetween === 0
							? SEARCH_MESSAGE.DIRECT
							: `${trip.stopsBetween} ${SEARCH_MESSAGE.STOPS_BETWEEN}`}
					</span>
				</div>
				<div className="text-right">
					<p className="tabular text-2xl font-extrabold text-ink">{formatTime(trip.to.at)}</p>
					<p className="text-sm text-ink-muted">{trip.to.stopName}</p>
				</div>
			</div>
			<footer className="flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-line pt-3">
				<div className="flex flex-col gap-1">
					<span className="flex items-center gap-1.5 text-xs text-ink-muted">
						<Icon name={ICON.BUS} className="h-4 w-4" />
						{trip.vehicleCode}
						{COMMON_MESSAGE.SEPARATOR}
						<span
							className={
								trip.seatsAvailable < FEW_SEATS ? "font-semibold text-danger" : "font-semibold text-success"
							}
						>
							{soldOut ? SEARCH_MESSAGE.FULL : `${trip.seatsAvailable} ${SEARCH_MESSAGE.SEATS_LEFT}`}
						</span>
					</span>
					<p className="tabular text-xl font-extrabold text-primary">
						{formatRupiah(trip.fare.amount)}
						<span className="text-xs font-semibold text-ink-muted">{COMMON_MESSAGE.PER_PERSON}</span>
					</p>
				</div>
				{soldOut ? (
					<span className={buttonClass(BUTTON_VARIANT.SECONDARY, BUTTON_SIZE.MD, false)} aria-disabled="true">
						{SEARCH_MESSAGE.FULL}
					</span>
				) : (
					<Link
						to={tripPath(trip.tripId, trip.from.seq, trip.to.seq, props.pax)}
						className={buttonClass(BUTTON_VARIANT.CTA, BUTTON_SIZE.MD, false)}
					>
						{SEARCH_MESSAGE.CHOOSE_SEATS}
						<Icon name={ICON.ARROW_RIGHT} className="h-4 w-4" />
					</Link>
				)}
			</footer>
		</article>
	);
};
