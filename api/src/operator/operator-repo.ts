import { A } from "@mobily/ts-belt";
import { BOOKING_STATUS, PAYMENT_STATUS, type TPaymentMethod, type TSalesChannel } from "@trayek/contracts";

export type TTripTotals = {
	revenue: number;
	tickets: number;
	boarded: number;
};

export const tripTotals = async (db: D1Database, tripId: string): Promise<TTripTotals> => {
	const row = await db
		.prepare(
			"SELECT (SELECT COALESCE(SUM(amount), 0) FROM bookings WHERE trip_id = ?1 AND status = ?2) AS revenue, (SELECT COUNT(*) FROM tickets WHERE trip_id = ?1) AS tickets, (SELECT COUNT(*) FROM tickets WHERE trip_id = ?1 AND boarded_at IS NOT NULL) AS boarded",
		)
		.bind(tripId, BOOKING_STATUS.CONFIRMED)
		.first<TTripTotals>();
	return row ?? { revenue: 0, tickets: 0, boarded: 0 };
};

export const bookingCodesByHold = async (db: D1Database, tripId: string): Promise<Map<string, string>> => {
	const { results } = await db
		.prepare("SELECT hold_id, code FROM bookings WHERE trip_id = ?")
		.bind(tripId)
		.all<{ hold_id: string; code: string }>();
	return new Map(A.map(results, (row) => [row.hold_id, row.code] as const));
};

export type TSaleRow = {
	confirmed_at: number;
	amount: number;
	channel: TSalesChannel;
	route_code: string;
	route_name: string;
	method: TPaymentMethod | null;
	seat_count: number;
};

export const listConfirmedSales = async (
	db: D1Database,
	start: number,
	end: number,
): Promise<readonly TSaleRow[]> => {
	const { results } = await db
		.prepare(
			"SELECT b.confirmed_at, b.amount, b.channel, r.code AS route_code, r.name AS route_name, (SELECT p.method FROM payments p WHERE p.booking_id = b.id AND p.status = ?1 ORDER BY p.paid_at DESC LIMIT 1) AS method, json_array_length(b.seats) AS seat_count FROM bookings b JOIN trips t ON t.id = b.trip_id JOIN routes r ON r.id = t.route_id WHERE b.status = ?2 AND b.confirmed_at >= ?3 AND b.confirmed_at < ?4",
		)
		.bind(PAYMENT_STATUS.PAID, BOOKING_STATUS.CONFIRMED, start, end)
		.all<TSaleRow>();
	return results;
};

export type TTripCapacityRow = {
	trip_id: string;
	layout_code: string;
	leg_count: number;
};

export type TTicketLegRow = {
	trip_id: string;
	seat: string;
	from_seq: number;
	to_seq: number;
};

export const listTripCapacity = async (
	db: D1Database,
	start: number,
	end: number,
): Promise<readonly TTripCapacityRow[]> => {
	const { results } = await db
		.prepare(
			"SELECT t.id AS trip_id, r.layout_code, (SELECT COUNT(*) - 1 FROM route_stops rs WHERE rs.route_id = r.id) AS leg_count FROM trips t JOIN routes r ON r.id = t.route_id WHERE t.departs_at >= ? AND t.departs_at < ?",
		)
		.bind(start, end)
		.all<TTripCapacityRow>();
	return results;
};

export const listTicketLegs = async (
	db: D1Database,
	start: number,
	end: number,
): Promise<readonly TTicketLegRow[]> => {
	const { results } = await db
		.prepare(
			"SELECT k.trip_id, k.seat, k.from_seq, k.to_seq FROM tickets k JOIN trips t ON t.id = k.trip_id WHERE t.departs_at >= ? AND t.departs_at < ?",
		)
		.bind(start, end)
		.all<TTicketLegRow>();
	return results;
};
