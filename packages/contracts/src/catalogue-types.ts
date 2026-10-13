import type { TFareRule, THealthStatus, TSeatState, TTripStatus, TVehicleClass } from "./keys";
import type { TLayoutCode, TSeatLayout } from "./seat-layout";

export type THealth = {
	status: THealthStatus;
	service: string;
	version: string;
	env: string;
	time: string;
};

export type TStop = {
	code: string;
	name: string;
	cityCode: string;
	cityName: string;
};

export type TCity = {
	code: string;
	name: string;
	province: string;
	stops: readonly TStop[];
};

export type TTripStop = {
	seq: number;
	stopCode: string;
	stopName: string;
	cityName: string;
	at: number;
};

export type TFareQuote = {
	amount: number;
	baseAmount: number;
	multiplierPercent: number;
	loadFactorPercent: number;
	rule: TFareRule;
	weekendUplift: boolean;
};

export type TSearchResult = {
	tripId: string;
	routeCode: string;
	routeName: string;
	vehicleClass: TVehicleClass;
	vehicleCode: string;
	layoutCode: TLayoutCode;
	from: TTripStop;
	to: TTripStop;
	durationMinutes: number;
	stopsBetween: number;
	seatsAvailable: number;
	seatsTotal: number;
	fare: TFareQuote;
	queueActive: boolean;
};

export type TSearchResponse = {
	from: TCity;
	to: TCity;
	date: string;
	trips: readonly TSearchResult[];
};

export type TTripDetail = {
	tripId: string;
	routeCode: string;
	routeName: string;
	vehicleClass: TVehicleClass;
	vehicleCode: string;
	status: TTripStatus;
	departsAt: number;
	stops: readonly TTripStop[];
	layout: TSeatLayout;
	queueActive: boolean;
};

export type TSeatView = {
	label: string;
	state: TSeatState;
};

export type TSeatMap = {
	tripId: string;
	fromSeq: number;
	toSeq: number;
	seats: readonly TSeatView[];
	available: number;
	fare: TFareQuote;
};

export type TSeedSummary = {
	seeded: boolean;
	trips: number;
	bookings: number;
	tickets: number;
};
