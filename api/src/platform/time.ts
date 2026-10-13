import { A } from "@mobily/ts-belt";

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;
export const WIB_OFFSET_MS = 7 * HOUR_MS;

const WIB_SUFFIX = "T00:00:00+07:00";
const ISO_DATE_LENGTH = 10;
const WEEKEND_UPLIFT_DAYS: readonly number[] = [0, 5];

export type TTimeWindow = {
	start: number;
	end: number;
};

export const wibDayWindow = (date: string): TTimeWindow => {
	const start = Date.parse(`${date}${WIB_SUFFIX}`);
	return { start, end: start + DAY_MS };
};

export const wibDateOf = (epochMs: number): string =>
	new Date(epochMs + WIB_OFFSET_MS).toISOString().slice(0, ISO_DATE_LENGTH);

export const addDays = (date: string, days: number): string =>
	wibDateOf(wibDayWindow(date).start + days * DAY_MS);

export const wibMinuteOfDay = (epochMs: number): number =>
	Math.floor(((epochMs + WIB_OFFSET_MS) % DAY_MS) / MINUTE_MS);

export const isWeekendUpliftDay = (epochMs: number): boolean =>
	A.includes(WEEKEND_UPLIFT_DAYS, new Date(epochMs + WIB_OFFSET_MS).getUTCDay());

export const toEpochSeconds = (epochMs: number): number => Math.floor(epochMs / SECOND_MS);
