import { A } from "@mobily/ts-belt";
import { ERROR_CODE, layoutGrid, type TTripDetail, type TTripStop } from "@trayek/contracts";
import { activeRoom } from "../admission/room-client";
import { required } from "../platform/errors";
import { MINUTE_MS } from "../platform/time";
import { findTrip, type TRouteStopRecord, type TTripRecord } from "./catalogue-repo";

export const SALES_CUTOFF_MS = 15 * MINUTE_MS;

export const stopTime = (trip: TTripRecord, stop: TRouteStopRecord): number =>
	trip.departsAt + stop.offsetMinutes * MINUTE_MS;

export const tripStop = (trip: TTripRecord, seq: number): TTripStop => {
	const stop = required(
		A.find(trip.stops, (candidate) => candidate.seq === seq),
		ERROR_CODE.INVALID_SEGMENT,
	);
	return {
		seq: stop.seq,
		stopCode: stop.stopCode,
		stopName: stop.stopName,
		cityName: stop.cityName,
		at: stopTime(trip, stop),
	};
};

export const tripStops = (trip: TTripRecord): readonly TTripStop[] =>
	A.map(trip.stops, (stop) => tripStop(trip, stop.seq));

export const tripDetail = (trip: TTripRecord): TTripDetail => ({
	tripId: trip.id,
	routeCode: trip.routeCode,
	routeName: trip.routeName,
	vehicleClass: trip.vehicleClass,
	vehicleCode: trip.vehicleCode,
	status: trip.status,
	departsAt: trip.departsAt,
	stops: tripStops(trip),
	layout: layoutGrid(trip.layoutCode),
	queueActive: activeRoom(trip) !== null,
});

export const legFares = (trip: TTripRecord): readonly number[] =>
	A.map(A.take(trip.stops, trip.legCount), (stop) => stop.fareToNext ?? 0);

export const loadTrip = async (db: D1Database, tripId: string): Promise<TTripRecord> =>
	required(await findTrip(db, tripId), ERROR_CODE.TRIP_NOT_FOUND);

export const isOnSale = (trip: TTripRecord, fromSeq: number, now: number): boolean =>
	tripStop(trip, fromSeq).at - now >= SALES_CUTOFF_MS;
