import type { FC, ReactElement } from "react";
import { useNavigate } from "react-router";
import { ICON, Icon } from "../../../components/icon";
import { QueryView } from "../../../components/query-view";
import { COMMON_MESSAGE } from "../../../messages/common/message";
import { GatedSeats } from "./_components/gated-seats";
import { SeatSkeleton } from "./_components/seat-skeleton";
import { useSegmentParams, useTrip } from "./_hooks/use-trip-seats";

export const SeatPage: FC = (): ReactElement => {
	const segment = useSegmentParams();
	const trip = useTrip(segment.tripId);
	const navigate = useNavigate();
	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-5">
			<button
				type="button"
				onClick={() => navigate(-1)}
				className="flex w-fit items-center gap-1 text-sm font-semibold text-primary"
			>
				<Icon name={ICON.CHEVRON_LEFT} className="h-4 w-4" />
				{COMMON_MESSAGE.BACK}
			</button>
			<QueryView query={trip} loading={<SeatSkeleton />}>
				{(tripData) => <GatedSeats trip={tripData} segment={segment} />}
			</QueryView>
		</div>
	);
};
