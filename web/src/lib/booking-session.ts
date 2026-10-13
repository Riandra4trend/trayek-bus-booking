import { LOG_EVENT, logger } from "./logger";

const KEY_PREFIX = "trayek.booking.";

export const saveBookingToken = (code: string, token: string): void => {
	try {
		window.localStorage.setItem(`${KEY_PREFIX}${code}`, token);
	} catch (error) {
		logger.warn(LOG_EVENT.STORAGE_UNAVAILABLE, { error });
	}
};

export const readBookingToken = (code: string): string | null => {
	try {
		return window.localStorage.getItem(`${KEY_PREFIX}${code}`);
	} catch (error) {
		logger.warn(LOG_EVENT.STORAGE_UNAVAILABLE, { error });
		return null;
	}
};
