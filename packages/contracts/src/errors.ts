import type { SEAT_STATE } from "./keys";

export const ERROR_CODE = {
	VALIDATION_ERROR: "validation_error",
	NOT_FOUND: "not_found",
	TRIP_NOT_FOUND: "trip_not_found",
	TRIP_CLOSED: "trip_closed",
	BOOKING_NOT_FOUND: "booking_not_found",
	BOOKING_FORBIDDEN: "booking_forbidden",
	INVALID_SEGMENT: "invalid_segment",
	UNKNOWN_SEAT: "unknown_seat",
	SEAT_UNAVAILABLE: "seat_unavailable",
	SEAT_OCCUPIED: "seat_occupied",
	ROUTE_NOT_FOUND: "route_not_found",
	ADMISSION_REQUIRED: "admission_required",
	ADMISSION_TICKET_NOT_FOUND: "admission_ticket_not_found",
	WAITING_ROOM_DISABLED: "waiting_room_disabled",
	HOLD_EXPIRED: "hold_expired",
	BOOKING_NOT_EDITABLE: "booking_not_editable",
	BOOKING_NOT_PAYABLE: "booking_not_payable",
	PASSENGERS_MISMATCH: "passengers_mismatch",
	PAYMENT_NOT_FOUND: "payment_not_found",
	WEBHOOK_SIGNATURE_INVALID: "webhook_signature_invalid",
	WEBHOOK_TIMESTAMP_STALE: "webhook_timestamp_stale",
	TICKETS_NOT_ISSUED: "tickets_not_issued",
	TICKET_INVALID: "ticket_invalid",
	TICKET_EXPIRED: "ticket_expired",
	TICKET_WRONG_TRIP: "ticket_wrong_trip",
	TICKET_WRONG_STOP: "ticket_wrong_stop",
	TICKET_NOT_ACTIVE: "ticket_not_active",
	DEMO_DISABLED: "demo_disabled",
	SERVICE_MISCONFIGURED: "service_misconfigured",
	INTERNAL_ERROR: "internal_error",
} as const;
export type TErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

export type TErrorBody = {
	code: TErrorCode;
	message: string;
	details: unknown;
	request_id: string;
};

export type TErrorEnvelope = {
	error: TErrorBody;
};

export type TSeatConflict = {
	seat: string;
	reason: typeof SEAT_STATE.SOLD | typeof SEAT_STATE.HELD | typeof SEAT_STATE.BLOCKED;
};
