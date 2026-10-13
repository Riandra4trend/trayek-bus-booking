import { A } from "@mobily/ts-belt";

export const LOCALE = "id-ID";
export const TIME_ZONE = "Asia/Jakarta";
const DIGIT_GROUP_SEPARATOR = " ";
const MINUTES_PER_HOUR = 60;
const SECOND_MS = 1000;
const DAY_MS = 86_400_000;
const WIB_OFFSET_MS = 7 * 3_600_000;
const ISO_DATE_LENGTH = 10;
const DAY_TIME_SEPARATOR = ", ";

const rupiahFormat = new Intl.NumberFormat(LOCALE, {
	style: "currency",
	currency: "IDR",
	maximumFractionDigits: 0,
});
const numberFormat = new Intl.NumberFormat(LOCALE);
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
	timeZone: TIME_ZONE,
	hour: "2-digit",
	minute: "2-digit",
});
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
	timeZone: TIME_ZONE,
	weekday: "short",
	day: "numeric",
	month: "short",
});
const longDayFormat = new Intl.DateTimeFormat(LOCALE, {
	timeZone: TIME_ZONE,
	weekday: "long",
	day: "numeric",
	month: "long",
	year: "numeric",
});

export const formatRupiah = (amount: number): string => rupiahFormat.format(amount).replace(/ /g, "");

export const formatNumber = (value: number): string => numberFormat.format(value);

export const formatTime = (epochMs: number): string => timeFormat.format(epochMs);

export const formatDay = (epochMs: number): string => dayFormat.format(epochMs);

export const formatLongDay = (epochMs: number): string => longDayFormat.format(epochMs);

export const formatDuration = (minutes: number): string => {
	const hours = Math.floor(minutes / MINUTES_PER_HOUR);
	const rest = minutes % MINUTES_PER_HOUR;
	return hours === 0 ? `${rest}m` : `${hours}j ${String(rest).padStart(2, "0")}m`;
};

export const formatCountdown = (remainingMs: number): string => {
	const totalSeconds = Math.max(0, Math.ceil(remainingMs / SECOND_MS));
	const minutes = Math.floor(totalSeconds / MINUTES_PER_HOUR);
	const seconds = totalSeconds % MINUTES_PER_HOUR;
	return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export const wibDate = (epochMs: number): string =>
	new Date(epochMs + WIB_OFFSET_MS).toISOString().slice(0, ISO_DATE_LENGTH);

export const formatMomentNear = (epochMs: number, referenceMs: number): string =>
	wibDate(epochMs) === wibDate(referenceMs)
		? formatTime(epochMs)
		: `${formatDay(epochMs)}${DAY_TIME_SEPARATOR}${formatTime(epochMs)}`;

export const wibDateToEpoch = (date: string): number => Date.parse(`${date}T12:00:00+07:00`);

export const addDaysToDate = (date: string, days: number): string =>
	wibDate(wibDateToEpoch(date) + days * DAY_MS);

export const groupDigits = (value: string, size: number): string =>
	A.join(value.match(new RegExp(`.{1,${size}}`, "g")) ?? [], DIGIT_GROUP_SEPARATOR);
