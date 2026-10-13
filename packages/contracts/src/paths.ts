import { A, D } from "@mobily/ts-belt";

export const API_PATH = {
	HEALTH: "/health",
	API_HEALTH: "/api/health",
	CITIES: "/api/cities",
	SEARCH: "/api/search",
	TRIP: "/api/trips/:tripId",
	TRIP_SEATS: "/api/trips/:tripId/seats",
	TRIP_HOLDS: "/api/trips/:tripId/holds",
	TRIP_ADMISSION: "/api/trips/:tripId/admission",
	TRIP_ADMISSION_TICKET: "/api/trips/:tripId/admission/:ticketId",
	BOOKING: "/api/bookings/:code",
	BOOKING_HOLD: "/api/bookings/:code/hold",
	BOOKING_PASSENGERS: "/api/bookings/:code/passengers",
	BOOKING_PAYMENTS: "/api/bookings/:code/payments",
	BOOKING_TICKETS: "/api/bookings/:code/tickets",
	PAYMENT_WEBHOOK: "/api/payments/webhook",
	TICKET_PUBLIC_KEY: "/api/tickets/public-key",
	OPERATOR_TRIPS: "/api/operator/trips",
	OPERATOR_TRIP_MATRIX: "/api/operator/trips/:tripId/seat-matrix",
	OPERATOR_TRIP_MANIFEST: "/api/operator/trips/:tripId/manifest",
	OPERATOR_TRIP_SEAT: "/api/operator/trips/:tripId/seats/:seat",
	OPERATOR_CHECK_IN: "/api/operator/check-in",
	OPERATOR_REVENUE: "/api/operator/revenue",
	OPERATOR_WAITING_ROOMS: "/api/operator/waiting-rooms",
	OPERATOR_WAITING_ROOM: "/api/operator/waiting-rooms/:routeId/:date",
	DEV_SEED: "/api/dev/seed",
	DEV_SIMULATE_PAYMENT: "/api/dev/payments/:paymentId/simulate",
	DEV_WAITING_ROOM_SURGE: "/api/dev/waiting-rooms/:routeId/:date/surge",
} as const;
export type TApiPath = (typeof API_PATH)[keyof typeof API_PATH];

export const fillPath = (template: TApiPath, params: Record<string, string>): string =>
	A.reduce(D.toPairs(params), template as string, (path, [key, value]) =>
		path.replace(`:${key}`, encodeURIComponent(value)),
	);
