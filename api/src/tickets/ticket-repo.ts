import { A } from "@mobily/ts-belt";
import type { TTicketStatusKey } from "./ticket-status";

export type TTicketRecord = {
	id: string;
	bookingId: string;
	tripId: string;
	seat: string;
	passengerName: string;
	fromSeq: number;
	toSeq: number;
	status: TTicketStatusKey;
	issuedAt: number;
	boardedAt: number | null;
	boardedSeq: number | null;
};

type TTicketRow = {
	id: string;
	booking_id: string;
	trip_id: string;
	seat: string;
	passenger_name: string;
	from_seq: number;
	to_seq: number;
	status: TTicketStatusKey;
	issued_at: number;
	boarded_at: number | null;
	boarded_seq: number | null;
};

export type TTicketWithContact = TTicketRecord & {
	bookingCode: string;
	contactPhone: string | null;
};

const toRecord = (row: TTicketRow): TTicketRecord => ({
	id: row.id,
	bookingId: row.booking_id,
	tripId: row.trip_id,
	seat: row.seat,
	passengerName: row.passenger_name,
	fromSeq: row.from_seq,
	toSeq: row.to_seq,
	status: row.status,
	issuedAt: row.issued_at,
	boardedAt: row.boarded_at,
	boardedSeq: row.boarded_seq,
});

export const insertTicketStatement = (db: D1Database, ticket: TTicketRecord): D1PreparedStatement =>
	db
		.prepare(
			"INSERT INTO tickets (id, booking_id, trip_id, seat, passenger_name, from_seq, to_seq, status, issued_at, boarded_at, boarded_seq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (booking_id, seat) DO NOTHING",
		)
		.bind(
			ticket.id,
			ticket.bookingId,
			ticket.tripId,
			ticket.seat,
			ticket.passengerName,
			ticket.fromSeq,
			ticket.toSeq,
			ticket.status,
			ticket.issuedAt,
			ticket.boardedAt,
			ticket.boardedSeq,
		);

export const listBookingTickets = async (
	db: D1Database,
	bookingId: string,
): Promise<readonly TTicketRecord[]> => {
	const { results } = await db
		.prepare("SELECT * FROM tickets WHERE booking_id = ? ORDER BY seat")
		.bind(bookingId)
		.all<TTicketRow>();
	return A.map(results, toRecord);
};

export const findTicket = async (db: D1Database, ticketId: string): Promise<TTicketWithContact | null> => {
	const row = await db
		.prepare(
			"SELECT t.*, b.code AS booking_code, b.contact_phone AS contact_phone FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE t.id = ?",
		)
		.bind(ticketId)
		.first<TTicketRow & { booking_code: string; contact_phone: string | null }>();
	return row === null
		? null
		: { ...toRecord(row), bookingCode: row.booking_code, contactPhone: row.contact_phone };
};

export const listTripTickets = async (
	db: D1Database,
	tripId: string,
): Promise<readonly TTicketWithContact[]> => {
	const { results } = await db
		.prepare(
			"SELECT t.*, b.code AS booking_code, b.contact_phone AS contact_phone FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE t.trip_id = ? ORDER BY t.from_seq, t.seat",
		)
		.bind(tripId)
		.all<TTicketRow & { booking_code: string; contact_phone: string | null }>();
	return A.map(results, (row) => ({
		...toRecord(row),
		bookingCode: row.booking_code,
		contactPhone: row.contact_phone,
	}));
};

export const markBoarded = async (
	db: D1Database,
	ticketId: string,
	stopSeq: number,
	now: number,
): Promise<boolean> => {
	const result = await db
		.prepare("UPDATE tickets SET boarded_at = ?, boarded_seq = ? WHERE id = ? AND boarded_at IS NULL")
		.bind(now, stopSeq, ticketId)
		.run();
	return result.meta.changes > 0;
};
