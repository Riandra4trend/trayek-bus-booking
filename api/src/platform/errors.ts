import { ERROR_CODE, type TErrorCode } from "@trayek/contracts";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ERROR_MESSAGE } from "../messages/errors/message";

const ERROR_STATUS = {
	[ERROR_CODE.VALIDATION_ERROR]: 422,
	[ERROR_CODE.NOT_FOUND]: 404,
	[ERROR_CODE.TRIP_NOT_FOUND]: 404,
	[ERROR_CODE.TRIP_CLOSED]: 409,
	[ERROR_CODE.BOOKING_NOT_FOUND]: 404,
	[ERROR_CODE.BOOKING_FORBIDDEN]: 403,
	[ERROR_CODE.INVALID_SEGMENT]: 422,
	[ERROR_CODE.UNKNOWN_SEAT]: 422,
	[ERROR_CODE.SEAT_UNAVAILABLE]: 409,
	[ERROR_CODE.SEAT_OCCUPIED]: 409,
	[ERROR_CODE.ROUTE_NOT_FOUND]: 404,
	[ERROR_CODE.ADMISSION_REQUIRED]: 428,
	[ERROR_CODE.ADMISSION_TICKET_NOT_FOUND]: 404,
	[ERROR_CODE.WAITING_ROOM_DISABLED]: 409,
	[ERROR_CODE.HOLD_EXPIRED]: 410,
	[ERROR_CODE.BOOKING_NOT_EDITABLE]: 409,
	[ERROR_CODE.BOOKING_NOT_PAYABLE]: 409,
	[ERROR_CODE.PASSENGERS_MISMATCH]: 422,
	[ERROR_CODE.PAYMENT_NOT_FOUND]: 404,
	[ERROR_CODE.WEBHOOK_SIGNATURE_INVALID]: 401,
	[ERROR_CODE.WEBHOOK_TIMESTAMP_STALE]: 401,
	[ERROR_CODE.TICKETS_NOT_ISSUED]: 409,
	[ERROR_CODE.TICKET_INVALID]: 422,
	[ERROR_CODE.TICKET_EXPIRED]: 422,
	[ERROR_CODE.TICKET_WRONG_TRIP]: 422,
	[ERROR_CODE.TICKET_WRONG_STOP]: 422,
	[ERROR_CODE.TICKET_NOT_ACTIVE]: 422,
	[ERROR_CODE.DEMO_DISABLED]: 404,
	[ERROR_CODE.SERVICE_MISCONFIGURED]: 503,
	[ERROR_CODE.INTERNAL_ERROR]: 500,
} as const satisfies Record<TErrorCode, ContentfulStatusCode>;

export class EAppError extends Error {
	readonly code: TErrorCode;
	readonly status: ContentfulStatusCode;
	readonly details: unknown;

	constructor(code: TErrorCode, details: unknown = null) {
		super(ERROR_MESSAGE[code]);
		this.name = "EAppError";
		this.code = code;
		this.status = ERROR_STATUS[code];
		this.details = details;
	}
}

export const appError = (code: TErrorCode, details: unknown = null): EAppError =>
	new EAppError(code, details);

export const isAppError = (value: unknown): value is EAppError => value instanceof EAppError;

export const ensure = (condition: boolean, code: TErrorCode, details: unknown = null): void => {
	if (!condition) {
		throw appError(code, details);
	}
};

export const required = <T>(value: T | null | undefined, code: TErrorCode): T => {
	if (value === null || value === undefined) {
		throw appError(code);
	}
	return value;
};
