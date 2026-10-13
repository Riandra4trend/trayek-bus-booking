import type { TTripDetail } from "./catalogue-types";
import type { TCheckInResult, TSeatState, TTripStatus, TVehicleClass } from "./keys";

export type TLegLoad = {
	seq: number;
	fromName: string;
	toName: string;
	fromCity: string;
	toCity: string;
	sold: number;
	held: number;
	blocked: number;
	capacity: number;
};

export type TSeatBlockResult = {
	tripId: string;
	seat: string;
	blocked: boolean;
};

export type TOperatorTrip = {
	tripId: string;
	routeCode: string;
	routeName: string;
	vehicleClass: TVehicleClass;
	vehicleCode: string;
	status: TTripStatus;
	departsAt: number;
	arrivesAt: number;
	seatsTotal: number;
	legs: readonly TLegLoad[];
	loadFactorPercent: number;
	revenue: number;
	tickets: number;
	boarded: number;
};

export type TOperatorTripsResponse = {
	date: string;
	trips: readonly TOperatorTrip[];
};

export type TMatrixCell = {
	state: TSeatState;
	bookingCode: string | null;
};

export type TMatrixRow = {
	label: string;
	cells: readonly TMatrixCell[];
	resold: boolean;
};

export type TSeatMatrix = {
	trip: TTripDetail;
	legs: readonly TLegLoad[];
	rows: readonly TMatrixRow[];
	resoldSeats: number;
};

export type TManifestEntry = {
	ticketId: string;
	bookingCode: string;
	seat: string;
	passengerName: string;
	phoneMasked: string;
	fromName: string;
	toName: string;
	boardedAt: number | null;
};

export type TManifestStop = {
	seq: number;
	stopName: string;
	cityName: string;
	at: number;
	boarding: readonly TManifestEntry[];
	alighting: readonly TManifestEntry[];
	onboardAfter: number;
};

export type TManifest = {
	trip: TTripDetail;
	stops: readonly TManifestStop[];
	totalTickets: number;
	boarded: number;
};

export type TCheckInResponse = {
	result: TCheckInResult;
	ticketId: string;
	bookingCode: string;
	seat: string;
	passengerName: string;
	fromName: string;
	toName: string;
	boardedAt: number;
};

export type TRevenueDay = {
	date: string;
	revenue: number;
	tickets: number;
};

export type TRevenueBreakdown = {
	key: string;
	label: string;
	revenue: number;
	tickets: number;
};

export type TRevenueSummary = {
	fromDate: string;
	toDate: string;
	revenue: number;
	tickets: number;
	bookings: number;
	averageFare: number;
	seatLegsSold: number;
	seatLegsCapacity: number;
	loadFactorPercent: number;
	resoldSeatLegs: number;
	days: readonly TRevenueDay[];
	byRoute: readonly TRevenueBreakdown[];
	byMethod: readonly TRevenueBreakdown[];
	byChannel: readonly TRevenueBreakdown[];
};
