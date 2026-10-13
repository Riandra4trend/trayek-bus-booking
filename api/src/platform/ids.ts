import { A } from "@mobily/ts-belt";
import { toBase64Url } from "./encoding";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const BOOKING_CODE_LENGTH = 8;
const SHORT_ID_LENGTH = 12;
const ACCESS_TOKEN_BYTES = 24;

export const ID_PREFIX = {
	HOLD: "hld",
	BOOKING: "bkg",
	PAYMENT: "pay",
	TICKET: "tkt",
	EVENT: "evt",
	TRIP: "trp",
	ADMISSION: "adm",
} as const;
export type TIdPrefix = (typeof ID_PREFIX)[keyof typeof ID_PREFIX];

const randomCode = (length: number): string => {
	const bytes = crypto.getRandomValues(new Uint8Array(length));
	return A.join(
		A.map(Array.from(bytes), (byte) => CODE_ALPHABET.charAt(byte % CODE_ALPHABET.length)),
		"",
	);
};

export const newBookingCode = (): string => randomCode(BOOKING_CODE_LENGTH);

export const newId = (prefix: TIdPrefix): string => `${prefix}_${randomCode(SHORT_ID_LENGTH)}`;

export const newAccessToken = (): string =>
	toBase64Url(crypto.getRandomValues(new Uint8Array(ACCESS_TOKEN_BYTES)));
