import type { TTripDetail } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ErrorState } from "../../../../components/error-state";
import { QueryView } from "../../../../components/query-view";
import { ADMISSION_PHASE } from "../_hooks/admission-logic";
import { boardingLabel, segmentName } from "../_hooks/trip-labels";
import { useAdmission } from "../_hooks/use-admission";
import type { THoldAdmission } from "../_hooks/use-hold-seats";
import { type TSegmentParams, useSeatMap } from "../_hooks/use-trip-seats";
import { SeatSelector } from "./seat-selector";
import { SeatSkeleton } from "./seat-skeleton";
import { WaitingRoom } from "./waiting-room";

type TGatedSeatsProps = {
	trip: TTripDetail;
	segment: TSegmentParams;
};

type TOpenSeatsProps = TGatedSeatsProps & {
	admission: THoldAdmission;
	accessUntil: number | null;
};

const OpenSeats: FC<TOpenSeatsProps> = (props): ReactElement => {
	const seatMap = useSeatMap(props.segment);
	return (
		<QueryView query={seatMap} loading={<SeatSkeleton />}>
			{(data) => (
				<SeatSelector
					trip={props.trip}
					seatMap={data}
					segment={props.segment}
					admission={props.admission}
					accessUntil={props.accessUntil}
				/>
			)}
		</QueryView>
	);
};

export const GatedSeats: FC<TGatedSeatsProps> = (props): ReactElement => {
	const gate = useAdmission(props.trip);
	return match(gate.phase)
		.with(ADMISSION_PHASE.OPEN, ADMISSION_PHASE.ADMITTED, () => (
			<OpenSeats
				trip={props.trip}
				segment={props.segment}
				admission={gate.hold}
				accessUntil={gate.accessUntil}
			/>
		))
		.with(ADMISSION_PHASE.WAITING, () =>
			gate.admission === null ? (
				<SeatSkeleton />
			) : (
				<WaitingRoom
					title={segmentName(props.trip, props.segment)}
					subtitle={boardingLabel(props.trip, props.segment)}
					admission={gate.admission}
					firstPosition={gate.firstPosition}
				/>
			),
		)
		.with(ADMISSION_PHASE.CHECKING, () => <SeatSkeleton />)
		.with(ADMISSION_PHASE.ERROR, () => <ErrorState error={gate.error} onRetry={gate.retry} />)
		.exhaustive();
};
