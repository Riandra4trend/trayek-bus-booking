import { LOG_EVENT, logger } from "./logger";

const KEY_PREFIX = "trayek.admission.";
const PASS_SAFETY_MARGIN_MS = 30_000;

export type TStoredAdmission = {
	ticketId: string;
	firstPosition: number;
	pass: string | null;
	passExpiresAt: number | null;
};

const isStoredAdmission = (value: unknown): value is TStoredAdmission =>
	typeof value === "object" && value !== null && "ticketId" in value && "firstPosition" in value;

export const readAdmission = (tripId: string): TStoredAdmission | null => {
	try {
		const raw = window.sessionStorage.getItem(`${KEY_PREFIX}${tripId}`);
		const parsed: unknown = raw === null ? null : JSON.parse(raw);
		return isStoredAdmission(parsed) ? parsed : null;
	} catch (error) {
		logger.warn(LOG_EVENT.STORAGE_UNAVAILABLE, { error });
		return null;
	}
};

export const saveAdmission = (tripId: string, admission: TStoredAdmission): void => {
	try {
		window.sessionStorage.setItem(`${KEY_PREFIX}${tripId}`, JSON.stringify(admission));
	} catch (error) {
		logger.warn(LOG_EVENT.STORAGE_UNAVAILABLE, { error });
	}
};

export const clearAdmission = (tripId: string): void => {
	try {
		window.sessionStorage.removeItem(`${KEY_PREFIX}${tripId}`);
	} catch (error) {
		logger.warn(LOG_EVENT.STORAGE_UNAVAILABLE, { error });
	}
};

export const usablePass = (stored: TStoredAdmission | null, now: number): string | null =>
	stored !== null && stored.pass !== null && (stored.passExpiresAt ?? 0) - PASS_SAFETY_MARGIN_MS > now
		? stored.pass
		: null;
