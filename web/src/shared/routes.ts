export const APP_ROUTE = {
	HOME: "/",
	RESULTS: "/cari",
	TRIP: "/perjalanan/:tripId",
	PASSENGERS: "/pesanan/:code/penumpang",
	PAYMENT: "/pesanan/:code/bayar",
	TICKETS: "/pesanan/:code/tiket",
	OPERATOR: "/operator",
	OPERATOR_TRIP: "/operator/perjalanan/:tripId",
	OPERATOR_CHECK_IN: "/operator/boarding",
	OPERATOR_REVENUE: "/operator/pendapatan",
	OPERATOR_WAITING_ROOMS: "/operator/ruang-tunggu",
} as const;

export const SEARCH_PARAM = {
	FROM: "dari",
	TO: "ke",
	DATE: "tanggal",
	PAX: "penumpang",
	FROM_SEQ: "naik",
	TO_SEQ: "turun",
	LEG: "ruas",
	TAB: "tab",
	TRIP: "trip",
	STOP: "stop",
	SEAT: "kursi",
} as const;

export type TSearchParams = {
	from: string;
	to: string;
	date: string;
	pax: number;
};

export const resultsPath = (params: TSearchParams): string =>
	`${APP_ROUTE.RESULTS}?${new URLSearchParams({
		[SEARCH_PARAM.FROM]: params.from,
		[SEARCH_PARAM.TO]: params.to,
		[SEARCH_PARAM.DATE]: params.date,
		[SEARCH_PARAM.PAX]: String(params.pax),
	}).toString()}`;

export const tripPath = (tripId: string, fromSeq: number, toSeq: number, pax: number): string =>
	`${APP_ROUTE.TRIP.replace(":tripId", encodeURIComponent(tripId))}?${new URLSearchParams({
		[SEARCH_PARAM.FROM_SEQ]: String(fromSeq),
		[SEARCH_PARAM.TO_SEQ]: String(toSeq),
		[SEARCH_PARAM.PAX]: String(pax),
	}).toString()}`;

export const bookingPath = (
	route: typeof APP_ROUTE.PASSENGERS | typeof APP_ROUTE.PAYMENT | typeof APP_ROUTE.TICKETS,
	code: string,
): string => route.replace(":code", encodeURIComponent(code));

export const operatorTripPath = (tripId: string): string =>
	APP_ROUTE.OPERATOR_TRIP.replace(":tripId", encodeURIComponent(tripId));
