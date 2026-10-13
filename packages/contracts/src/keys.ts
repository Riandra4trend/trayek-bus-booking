export const SEAT_STATE = {
	AVAILABLE: "available",
	YOURS: "yours",
	HELD: "held",
	SOLD: "sold",
	BLOCKED: "blocked",
} as const;
export type TSeatState = (typeof SEAT_STATE)[keyof typeof SEAT_STATE];

export const BOOKING_STATUS = {
	HELD: "HELD",
	PENDING_PAYMENT: "PENDING_PAYMENT",
	CONFIRMED: "CONFIRMED",
	EXPIRED: "EXPIRED",
	CANCELLED: "CANCELLED",
	REFUND_REQUIRED: "REFUND_REQUIRED",
} as const;
export type TBookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export const PAYMENT_STATUS = {
	PENDING: "PENDING",
	PAID: "PAID",
	FAILED: "FAILED",
	EXPIRED: "EXPIRED",
	REFUNDED: "REFUNDED",
} as const;
export type TPaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_METHOD = {
	QRIS: "QRIS",
	VIRTUAL_ACCOUNT: "VIRTUAL_ACCOUNT",
} as const;
export type TPaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const PAYMENT_EVENT_TYPE = {
	PAID: "payment.paid",
	FAILED: "payment.failed",
	EXPIRED: "payment.expired",
	REFUNDED: "payment.refunded",
} as const;
export type TPaymentEventType = (typeof PAYMENT_EVENT_TYPE)[keyof typeof PAYMENT_EVENT_TYPE];

export const SIMULATED_OUTCOME = {
	PAID: "paid",
	FAILED: "failed",
	EXPIRED: "expired",
} as const;
export type TSimulatedOutcome = (typeof SIMULATED_OUTCOME)[keyof typeof SIMULATED_OUTCOME];

export const CONFIRM_OUTCOME = {
	CONFIRMED: "CONFIRMED",
	REACQUIRED: "REACQUIRED",
	REASSIGNED: "REASSIGNED",
	UNAVAILABLE: "UNAVAILABLE",
} as const;
export type TConfirmOutcome = (typeof CONFIRM_OUTCOME)[keyof typeof CONFIRM_OUTCOME];

export const CHECK_IN_RESULT = {
	BOARDED: "BOARDED",
	ALREADY_BOARDED: "ALREADY_BOARDED",
} as const;
export type TCheckInResult = (typeof CHECK_IN_RESULT)[keyof typeof CHECK_IN_RESULT];

export const SALES_CHANNEL = {
	WEB: "WEB",
	AGENT: "AGENT",
	COUNTER: "COUNTER",
	WHATSAPP: "WHATSAPP",
} as const;
export type TSalesChannel = (typeof SALES_CHANNEL)[keyof typeof SALES_CHANNEL];

export const VEHICLE_CLASS = {
	EXECUTIVE: "EXECUTIVE",
	SUITE: "SUITE",
	SHUTTLE: "SHUTTLE",
} as const;
export type TVehicleClass = (typeof VEHICLE_CLASS)[keyof typeof VEHICLE_CLASS];

export const TRIP_STATUS = {
	SCHEDULED: "SCHEDULED",
	DEPARTED: "DEPARTED",
	COMPLETED: "COMPLETED",
	CANCELLED: "CANCELLED",
} as const;
export type TTripStatus = (typeof TRIP_STATUS)[keyof typeof TRIP_STATUS];

export const FARE_RULE = {
	STANDARD: "STANDARD",
	BUSY: "BUSY",
	NEAR_FULL: "NEAR_FULL",
} as const;
export type TFareRule = (typeof FARE_RULE)[keyof typeof FARE_RULE];

export const HEALTH_STATUS = {
	OK: "ok",
} as const;
export type THealthStatus = (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS];

export const ADMISSION_STATUS = {
	OPEN: "open",
	WAITING: "waiting",
	ADMITTED: "admitted",
	EXPIRED: "expired",
} as const;
export type TAdmissionStatus = (typeof ADMISSION_STATUS)[keyof typeof ADMISSION_STATUS];

export const ADMISSION_LIMIT = {
	MIN_RATE_PER_MINUTE: 1,
	MAX_RATE_PER_MINUTE: 600,
	MIN_BURST: 1,
	MAX_BURST: 500,
	MAX_SURGE: 1000,
	DEFAULT_RATE_PER_MINUTE: 60,
	DEFAULT_BURST: 20,
} as const;

export const HEADER = {
	REQUEST_ID: "x-request-id",
	BOOKING_TOKEN: "x-booking-token",
	ADMISSION_PASS: "x-admission-pass",
	SIGNATURE: "x-trayek-signature",
	TIMESTAMP: "x-trayek-timestamp",
	CONTENT_TYPE: "content-type",
} as const;

export const BOOKING_LIMIT = {
	MAX_SEATS: 6,
	MIN_NAME_LENGTH: 2,
	MAX_NAME_LENGTH: 60,
} as const;
