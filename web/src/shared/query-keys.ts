export const QUERY_KEY = {
	CITIES: "cities",
	SEARCH: "search",
	TRIP: "trip",
	SEATS: "seats",
	BOOKING: "booking",
	TICKETS: "tickets",
	OPERATOR_TRIPS: "operator-trips",
	SEAT_MATRIX: "seat-matrix",
	MANIFEST: "manifest",
	REVENUE: "revenue",
	ADMISSION: "admission",
	WAITING_ROOMS: "waiting-rooms",
} as const;

export const QUERY_STATUS = {
	PENDING: "pending",
	ERROR: "error",
	SUCCESS: "success",
} as const;
