import { A } from "@mobily/ts-belt";
import {
	ERROR_CODE,
	type TCity,
	type TSearchQuery,
	type TSearchResponse,
	type TSearchResult,
} from "@trayek/contracts";
import { activeRoom } from "../admission/room-client";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import type { TLegCount } from "../inventory/types";
import { required } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { isWeekendUpliftDay, MINUTE_MS, wibDayWindow } from "../platform/time";
import { loadPercent, quoteFare } from "../pricing/fare";
import { listCities, searchTripRows, type TSearchRow, type TTripRecord } from "./catalogue-repo";
import { legFares, loadTrip, SALES_CUTOFF_MS, tripStop } from "./trip-view";

export const legLoadPercents = (loads: readonly TLegCount[], seatCount: number): readonly number[] =>
	A.map(loads, (load) => loadPercent(load.sold + load.held, seatCount - load.blocked));

export const quoteFor = (
	trip: TTripRecord,
	fromSeq: number,
	toSeq: number,
	loads: readonly TLegCount[],
	seatCount: number,
): ReturnType<typeof quoteFare> =>
	quoteFare({
		legFares: legFares(trip),
		fromSeq,
		toSeq,
		vehicleClass: trip.vehicleClass,
		legLoadPercents: legLoadPercents(loads, seatCount),
		weekendUplift: isWeekendUpliftDay(tripStop(trip, fromSeq).at),
	});

const resultFor = async (deps: TRequestDeps, row: TSearchRow): Promise<TSearchResult | null> => {
	const trip = await loadTrip(deps.env.DB, row.trip_id);
	const summary = await inventoryStub(deps.env, trip.id).summary(
		inventoryConfig(trip),
		row.from_seq,
		row.to_seq,
		deps.now,
		null,
	);
	if (summary === null) {
		return null;
	}
	const from = tripStop(trip, row.from_seq);
	const to = tripStop(trip, row.to_seq);
	return {
		tripId: trip.id,
		routeCode: trip.routeCode,
		routeName: trip.routeName,
		vehicleClass: trip.vehicleClass,
		vehicleCode: trip.vehicleCode,
		layoutCode: trip.layoutCode,
		from,
		to,
		durationMinutes: Math.round((to.at - from.at) / MINUTE_MS),
		stopsBetween: row.to_seq - row.from_seq - 1,
		seatsAvailable: summary.available,
		seatsTotal: summary.seatCount,
		fare: quoteFor(trip, row.from_seq, row.to_seq, summary.legLoads, summary.seatCount),
		queueActive: activeRoom(trip) !== null,
	};
};

const cityOf = (cities: readonly TCity[], code: string): TCity =>
	required(
		A.find(cities, (city) => city.code === code),
		ERROR_CODE.NOT_FOUND,
	);

export const searchTrips = async (deps: TRequestDeps, query: TSearchQuery): Promise<TSearchResponse> => {
	const cities = await listCities(deps.env.DB);
	const from = cityOf(cities, query.from);
	const to = cityOf(cities, query.to);
	const window = wibDayWindow(query.date);
	const rows = await searchTripRows(deps.env.DB, from.code, to.code, window.start, window.end);
	const results = await Promise.all(A.map(rows, (row) => resultFor(deps, row)));
	const trips = A.filter(
		A.filterMap(results, (result) => result ?? undefined),
		(result) => result.from.at - deps.now >= SALES_CUTOFF_MS,
	);
	return { from, to, date: query.date, trips };
};
