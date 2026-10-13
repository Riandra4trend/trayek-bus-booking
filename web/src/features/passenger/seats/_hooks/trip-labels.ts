import { A } from "@mobily/ts-belt";
import type { TTripDetail } from "@trayek/contracts";
import { formatDay, formatTime } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import type { TSegmentParams } from "./use-trip-seats";

export const segmentName = (trip: TTripDetail, segment: TSegmentParams): string =>
	`${A.get(trip.stops, segment.fromSeq)?.cityName ?? ""} ${COMMON_MESSAGE.ARROW} ${A.get(trip.stops, segment.toSeq)?.cityName ?? ""}`;

export const boardingLabel = (trip: TTripDetail, segment: TSegmentParams): string => {
	const from = A.get(trip.stops, segment.fromSeq);
	return from === undefined || from === null
		? ""
		: `${formatDay(from.at)}, ${formatTime(from.at)} ${COMMON_MESSAGE.WIB}`;
};
