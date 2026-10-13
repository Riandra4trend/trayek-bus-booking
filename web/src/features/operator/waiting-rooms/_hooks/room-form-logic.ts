import { ADMISSION_LIMIT, type TWaitingRoomInput, type TWaitingRoomView } from "@trayek/contracts";
import { WAITING_ROOM_MESSAGE } from "../../../../messages/waiting-room/message";

const SECONDS_PER_MINUTE = 60;

export type TRoomDraft = {
	ratePerMinute: string;
	burst: string;
};

export const draftOf = (room: TWaitingRoomView): TRoomDraft => ({
	ratePerMinute: String(room.ratePerMinute),
	burst: String(room.burst),
});

export const parseLimit = (raw: string, min: number, max: number): number | null => {
	const value = Number(raw.trim());
	return raw.trim().length > 0 && Number.isInteger(value) && value >= min && value <= max ? value : null;
};

export const parsedRate = (draft: TRoomDraft): number | null =>
	parseLimit(draft.ratePerMinute, ADMISSION_LIMIT.MIN_RATE_PER_MINUTE, ADMISSION_LIMIT.MAX_RATE_PER_MINUTE);

export const parsedBurst = (draft: TRoomDraft): number | null =>
	parseLimit(draft.burst, ADMISSION_LIMIT.MIN_BURST, ADMISSION_LIMIT.MAX_BURST);

export const draftInput = (draft: TRoomDraft, enabled: boolean): TWaitingRoomInput | null => {
	const ratePerMinute = parsedRate(draft);
	const burst = parsedBurst(draft);
	return ratePerMinute === null || burst === null ? null : { enabled, ratePerMinute, burst };
};

export const isDirty = (draft: TRoomDraft, room: TWaitingRoomView): boolean =>
	parsedRate(draft) !== room.ratePerMinute || parsedBurst(draft) !== room.burst;

export const toggledInput = (draft: TRoomDraft, room: TWaitingRoomView): TWaitingRoomInput => ({
	enabled: !room.enabled,
	ratePerMinute: parsedRate(draft) ?? room.ratePerMinute,
	burst: parsedBurst(draft) ?? room.burst,
});

export const formatShortDuration = (seconds: number): string =>
	seconds < SECONDS_PER_MINUTE
		? `${seconds} ${WAITING_ROOM_MESSAGE.SECONDS_SHORT}`
		: `${Math.ceil(seconds / SECONDS_PER_MINUTE)} ${WAITING_ROOM_MESSAGE.MINUTES_SHORT}`;
