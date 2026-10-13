import { A } from "@mobily/ts-belt";
import type { TManifest, TOperatorTrip, TOperatorTripsResponse, TSeatMatrix } from "@trayek/contracts";
import { listTripsDeparting, type TTripRecord } from "../catalogue/catalogue-repo";
import { loadTrip, tripDetail, tripStops } from "../catalogue/trip-view";
import { legCountOf } from "../inventory/bitmask";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import { soldMaskOf } from "../inventory/occupancy";
import type { TRequestDeps } from "../platform/http/types";
import { wibDayWindow } from "../platform/time";
import { loadPercent } from "../pricing/fare";
import { listTripTickets } from "../tickets/ticket-repo";
import { buildManifest } from "./manifest";
import { bookingCodesByHold, tripTotals } from "./operator-repo";
import { legLoadViews, matrixRows } from "./seat-matrix";

const operatorTrip = async (deps: TRequestDeps, trip: TTripRecord): Promise<TOperatorTrip> => {
	const [snapshot, totals] = await Promise.all([
		inventoryStub(deps.env, trip.id).snapshot(inventoryConfig(trip), deps.now),
		tripTotals(deps.env.DB, trip.id),
	]);
	const stops = tripStops(trip);
	const soldSeatLegs = A.reduce(
		snapshot.seats,
		0,
		(total, seat) => total + legCountOf(soldMaskOf(seat), trip.legCount),
	);
	return {
		tripId: trip.id,
		routeCode: trip.routeCode,
		routeName: trip.routeName,
		vehicleClass: trip.vehicleClass,
		vehicleCode: trip.vehicleCode,
		status: trip.status,
		departsAt: trip.departsAt,
		arrivesAt: A.last(stops)?.at ?? trip.departsAt,
		seatsTotal: A.length(snapshot.seats),
		legs: legLoadViews(snapshot.seats, stops, trip.legCount),
		loadFactorPercent: loadPercent(soldSeatLegs, A.length(snapshot.seats) * trip.legCount),
		revenue: totals.revenue,
		tickets: totals.tickets,
		boarded: totals.boarded,
	};
};

export const listOperatorTrips = async (
	deps: TRequestDeps,
	date: string,
): Promise<TOperatorTripsResponse> => {
	const window = wibDayWindow(date);
	const trips = await listTripsDeparting(deps.env.DB, window.start, window.end);
	return { date, trips: await Promise.all(A.map(trips, (trip) => operatorTrip(deps, trip))) };
};

export const seatMatrix = async (deps: TRequestDeps, tripId: string): Promise<TSeatMatrix> => {
	const trip = await loadTrip(deps.env.DB, tripId);
	const [snapshot, codes] = await Promise.all([
		inventoryStub(deps.env, trip.id).snapshot(inventoryConfig(trip), deps.now),
		bookingCodesByHold(deps.env.DB, trip.id),
	]);
	const rows = matrixRows(snapshot.seats, trip.legCount, (ref) => codes.get(ref) ?? null);
	return {
		trip: tripDetail(trip),
		legs: legLoadViews(snapshot.seats, tripStops(trip), trip.legCount),
		rows,
		resoldSeats: A.length(A.filter(rows, (row) => row.resold)),
	};
};

export const tripManifest = async (deps: TRequestDeps, tripId: string): Promise<TManifest> => {
	const trip = await loadTrip(deps.env.DB, tripId);
	const tickets = await listTripTickets(deps.env.DB, trip.id);
	return {
		trip: tripDetail(trip),
		stops: buildManifest(tripStops(trip), tickets),
		totalTickets: A.length(tickets),
		boarded: A.length(A.filter(tickets, (ticket) => ticket.boardedAt !== null)),
	};
};
