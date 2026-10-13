import { A } from "@mobily/ts-belt";
import {
	BOOKING_STATUS,
	type TBookingStatus,
	type TContact,
	type TFareRule,
	type TPassenger,
	type TSalesChannel,
} from "@trayek/contracts";

export type TBookingRecord = {
	id: string;
	code: string;
	tripId: string;
	holdId: string;
	fromSeq: number;
	toSeq: number;
	seats: readonly string[];
	status: TBookingStatus;
	amount: number;
	fareRule: TFareRule;
	channel: TSalesChannel;
	accessHash: string;
	contact: TContact | null;
	createdAt: number;
	expiresAt: number;
	confirmedAt: number | null;
	updatedAt: number;
};

type TBookingRow = {
	id: string;
	code: string;
	trip_id: string;
	hold_id: string;
	from_seq: number;
	to_seq: number;
	seats: string;
	status: TBookingStatus;
	amount: number;
	fare_rule: TFareRule;
	channel: TSalesChannel;
	access_hash: string;
	contact_name: string | null;
	contact_phone: string | null;
	contact_email: string | null;
	created_at: number;
	expires_at: number;
	confirmed_at: number | null;
	updated_at: number;
};

export const OPEN_STATUSES: readonly TBookingStatus[] = [BOOKING_STATUS.HELD, BOOKING_STATUS.PENDING_PAYMENT];

export const placeholders = (count: number): string => A.join(A.make(count, "?"), ", ");

const toRecord = (row: TBookingRow): TBookingRecord => ({
	id: row.id,
	code: row.code,
	tripId: row.trip_id,
	holdId: row.hold_id,
	fromSeq: row.from_seq,
	toSeq: row.to_seq,
	seats: JSON.parse(row.seats) as string[],
	status: row.status,
	amount: row.amount,
	fareRule: row.fare_rule,
	channel: row.channel,
	accessHash: row.access_hash,
	contact:
		row.contact_name === null || row.contact_phone === null
			? null
			: { name: row.contact_name, phone: row.contact_phone, email: row.contact_email },
	createdAt: row.created_at,
	expiresAt: row.expires_at,
	confirmedAt: row.confirmed_at,
	updatedAt: row.updated_at,
});

export const insertBookingStatement = (db: D1Database, booking: TBookingRecord): D1PreparedStatement =>
	db
		.prepare(
			"INSERT INTO bookings (id, code, trip_id, hold_id, from_seq, to_seq, seats, status, amount, fare_rule, channel, access_hash, contact_name, contact_phone, contact_email, created_at, expires_at, confirmed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		)
		.bind(
			booking.id,
			booking.code,
			booking.tripId,
			booking.holdId,
			booking.fromSeq,
			booking.toSeq,
			JSON.stringify(booking.seats),
			booking.status,
			booking.amount,
			booking.fareRule,
			booking.channel,
			booking.accessHash,
			booking.contact?.name ?? null,
			booking.contact?.phone ?? null,
			booking.contact?.email ?? null,
			booking.createdAt,
			booking.expiresAt,
			booking.confirmedAt,
			booking.updatedAt,
		);

export const insertBooking = async (db: D1Database, booking: TBookingRecord): Promise<void> => {
	await insertBookingStatement(db, booking).run();
};

const LOOKUP_SQL = {
	CODE: "SELECT * FROM bookings WHERE code = ?",
	ID: "SELECT * FROM bookings WHERE id = ?",
} as const;
type TLookupSql = (typeof LOOKUP_SQL)[keyof typeof LOOKUP_SQL];

const findOne = async (db: D1Database, sql: TLookupSql, value: string): Promise<TBookingRecord | null> => {
	const row = await db.prepare(sql).bind(value).first<TBookingRow>();
	return row === null ? null : toRecord(row);
};

export const findBookingByCode = (db: D1Database, code: string): Promise<TBookingRecord | null> =>
	findOne(db, LOOKUP_SQL.CODE, code);

export const findBookingById = (db: D1Database, id: string): Promise<TBookingRecord | null> =>
	findOne(db, LOOKUP_SQL.ID, id);

export const listPassengers = async (db: D1Database, bookingId: string): Promise<readonly TPassenger[]> => {
	const { results } = await db
		.prepare("SELECT seat, name FROM passengers WHERE booking_id = ? ORDER BY position")
		.bind(bookingId)
		.all<TPassenger>();
	return results;
};

export const passengerStatements = (
	db: D1Database,
	bookingId: string,
	passengers: readonly TPassenger[],
): readonly D1PreparedStatement[] => [
	db.prepare("DELETE FROM passengers WHERE booking_id = ?").bind(bookingId),
	...A.mapWithIndex(passengers, (position, passenger) =>
		db
			.prepare("INSERT INTO passengers (booking_id, position, seat, name) VALUES (?, ?, ?, ?)")
			.bind(bookingId, position, passenger.seat, passenger.name),
	),
];

export const savePassengerDetails = async (
	db: D1Database,
	bookingId: string,
	contact: TContact,
	passengers: readonly TPassenger[],
	now: number,
): Promise<void> => {
	await db.batch([
		db
			.prepare(
				"UPDATE bookings SET contact_name = ?, contact_phone = ?, contact_email = ?, updated_at = ? WHERE id = ?",
			)
			.bind(contact.name, contact.phone, contact.email, now, bookingId),
		...passengerStatements(db, bookingId, passengers),
	]);
};
