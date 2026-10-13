import { ERROR_CODE, type TErrorCode } from "@trayek/contracts";

export const ERROR_MESSAGE = {
	[ERROR_CODE.VALIDATION_ERROR]: "The request is not valid.",
	[ERROR_CODE.NOT_FOUND]: "The requested resource does not exist.",
	[ERROR_CODE.TRIP_NOT_FOUND]: "This trip does not exist.",
	[ERROR_CODE.TRIP_CLOSED]: "Sales for this part of the trip have closed.",
	[ERROR_CODE.BOOKING_NOT_FOUND]: "This booking does not exist.",
	[ERROR_CODE.BOOKING_FORBIDDEN]: "The booking token does not match this booking.",
	[ERROR_CODE.INVALID_SEGMENT]: "The boarding stop must come before the alighting stop on this trip.",
	[ERROR_CODE.UNKNOWN_SEAT]: "One or more seats do not exist on this vehicle.",
	[ERROR_CODE.SEAT_UNAVAILABLE]: "One or more seats are no longer available for these stops.",
	[ERROR_CODE.SEAT_OCCUPIED]: "This seat has a booking or a live hold, so it cannot be blocked.",
	[ERROR_CODE.ROUTE_NOT_FOUND]: "This route does not exist.",
	[ERROR_CODE.ADMISSION_REQUIRED]:
		"This trip is in a waiting room. Join the queue and use the admission pass to hold seats.",
	[ERROR_CODE.ADMISSION_TICKET_NOT_FOUND]: "This waiting room ticket does not exist.",
	[ERROR_CODE.WAITING_ROOM_DISABLED]: "Switch the waiting room on before simulating a surge.",
	[ERROR_CODE.HOLD_EXPIRED]: "The seat hold has expired. Please choose your seats again.",
	[ERROR_CODE.BOOKING_NOT_EDITABLE]: "This booking can no longer be changed.",
	[ERROR_CODE.BOOKING_NOT_PAYABLE]: "This booking cannot be paid yet. Add the passenger details first.",
	[ERROR_CODE.PASSENGERS_MISMATCH]: "Enter exactly one passenger for each held seat.",
	[ERROR_CODE.PAYMENT_NOT_FOUND]: "This payment does not exist.",
	[ERROR_CODE.WEBHOOK_SIGNATURE_INVALID]: "The webhook signature is not valid.",
	[ERROR_CODE.WEBHOOK_TIMESTAMP_STALE]: "The webhook timestamp is outside the accepted window.",
	[ERROR_CODE.TICKETS_NOT_ISSUED]: "Tickets are issued once the payment is confirmed.",
	[ERROR_CODE.TICKET_INVALID]: "This ticket code is not valid.",
	[ERROR_CODE.TICKET_EXPIRED]: "This ticket has expired.",
	[ERROR_CODE.TICKET_WRONG_TRIP]: "This ticket belongs to another trip.",
	[ERROR_CODE.TICKET_WRONG_STOP]: "This passenger boards at another stop.",
	[ERROR_CODE.TICKET_NOT_ACTIVE]: "This ticket is no longer active.",
	[ERROR_CODE.DEMO_DISABLED]: "Demo endpoints are disabled in this environment.",
	[ERROR_CODE.SERVICE_MISCONFIGURED]: "The service is not configured correctly.",
	[ERROR_CODE.INTERNAL_ERROR]: "Something went wrong on our side.",
} as const satisfies Record<TErrorCode, string>;

export const VALIDATION_MESSAGE = {
	INVALID_JSON: "Body must be valid JSON",
} as const;
