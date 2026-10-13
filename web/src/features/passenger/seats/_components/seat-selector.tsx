import type { TSeatMap, TTripDetail } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { ICON, Icon } from "../../../../components/icon";
import { SeatLegend } from "../../../../components/seat-legend";
import { SeatMap } from "../../../../components/seat-map";
import { formatRupiah, formatTime } from "../../../../lib/format";
import { SEAT_MAP_MODE } from "../../../../lib/seat-style";
import { ADMISSION_MESSAGE } from "../../../../messages/admission/message";
import { COMMON_MESSAGE, VEHICLE_CLASS_LABEL } from "../../../../messages/common/message";
import { TRIP_MESSAGE } from "../../../../messages/trip/message";
import { boardingLabel, segmentName } from "../_hooks/trip-labels";
import { type THoldAdmission, useHoldSeats } from "../_hooks/use-hold-seats";
import { useSeatSelection } from "../_hooks/use-seat-selection";
import type { TSegmentParams } from "../_hooks/use-trip-seats";
import { SeatActionBar } from "./seat-action-bar";
import { SegmentBanner } from "./segment-banner";

type TSeatSelectorProps = {
	trip: TTripDetail;
	seatMap: TSeatMap;
	segment: TSegmentParams;
	admission: THoldAdmission;
	accessUntil: number | null;
};

export const SeatSelector: FC<TSeatSelectorProps> = (props): ReactElement => {
	const selection = useSeatSelection(props.seatMap, props.segment.pax);
	const hold = useHoldSeats(props.segment, props.admission);
	return (
		<div className="flex flex-col gap-4">
			<header className="flex flex-col gap-1">
				<p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
					<Badge tone={BADGE_TONE.PRIMARY}>{VEHICLE_CLASS_LABEL[props.trip.vehicleClass]}</Badge>
					{props.trip.vehicleCode}
					{COMMON_MESSAGE.SEPARATOR}
					{boardingLabel(props.trip, props.segment)}
				</p>
				<h1 className="text-xl font-extrabold text-ink">{segmentName(props.trip, props.segment)}</h1>
				<p className="text-sm text-ink-muted">
					{TRIP_MESSAGE.FARE_FOR_SEGMENT}:{" "}
					<span className="tabular font-bold text-primary">{formatRupiah(props.seatMap.fare.amount)}</span>
					{COMMON_MESSAGE.PER_PERSON} {COMMON_MESSAGE.SEPARATOR} {props.seatMap.available}{" "}
					{COMMON_MESSAGE.SEATS_UNIT}
				</p>
			</header>
			{props.accessUntil === null ? null : (
				<p className="flex items-center gap-2 rounded-field bg-cta-soft px-3 py-2 text-xs font-semibold text-ink">
					<Icon name={ICON.CLOCK} className="h-4 w-4 shrink-0" />
					{ADMISSION_MESSAGE.ACCESS_UNTIL} {formatTime(props.accessUntil)} {COMMON_MESSAGE.WIB}
				</p>
			)}
			<SegmentBanner stops={props.trip.stops} fromSeq={props.segment.fromSeq} toSeq={props.segment.toSeq} />
			<SeatLegend compact />
			<SeatMap
				layout={props.trip.layout}
				states={selection.states}
				segment={segmentName(props.trip, props.segment)}
				mode={SEAT_MAP_MODE.SELECT}
				onToggle={selection.toggle}
			/>
			<p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
				<Icon name={ICON.REFRESH} className="h-3.5 w-3.5" />
				{TRIP_MESSAGE.REFRESHED}
			</p>
			<SeatActionBar
				selected={selection.selected}
				max={props.segment.pax}
				fare={props.seatMap.fare.amount}
				pending={hold.isPending}
				error={hold.error}
				onHold={() => hold.mutate(selection.selected)}
			/>
		</div>
	);
};
