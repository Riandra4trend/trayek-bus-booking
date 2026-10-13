import { A } from "@mobily/ts-belt";
import type { TPaymentMethod, TPaymentStatus, TWebhookEvent } from "@trayek/contracts";
import { placeholders } from "../bookings/booking-repo";
import { SECOND_MS } from "../platform/time";

export type TPaymentRecord = {
	id: string;
	bookingId: string;
	providerRef: string;
	method: TPaymentMethod;
	status: TPaymentStatus;
	amount: number;
	qrisPayload: string | null;
	vaNumber: string | null;
	bankName: string | null;
	expiresAt: number;
	paidAt: number | null;
	createdAt: number;
	updatedAt: number;
};

type TPaymentRow = {
	id: string;
	booking_id: string;
	provider_ref: string;
	method: TPaymentMethod;
	status: TPaymentStatus;
	amount: number;
	qris_payload: string | null;
	va_number: string | null;
	bank_name: string | null;
	expires_at: number;
	paid_at: number | null;
	created_at: number;
	updated_at: number;
};

export type TEventRecord = {
	isNew: boolean;
	processed: boolean;
};

const toRecord = (row: TPaymentRow): TPaymentRecord => ({
	id: row.id,
	bookingId: row.booking_id,
	providerRef: row.provider_ref,
	method: row.method,
	status: row.status,
	amount: row.amount,
	qrisPayload: row.qris_payload,
	vaNumber: row.va_number,
	bankName: row.bank_name,
	expiresAt: row.expires_at,
	paidAt: row.paid_at,
	createdAt: row.created_at,
	updatedAt: row.updated_at,
});

export const insertPaymentStatement = (db: D1Database, payment: TPaymentRecord): D1PreparedStatement =>
	db
		.prepare(
			"INSERT INTO payments (id, booking_id, provider_ref, method, status, amount, qris_payload, va_number, bank_name, expires_at, paid_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		)
		.bind(
			payment.id,
			payment.bookingId,
			payment.providerRef,
			payment.method,
			payment.status,
			payment.amount,
			payment.qrisPayload,
			payment.vaNumber,
			payment.bankName,
			payment.expiresAt,
			payment.paidAt,
			payment.createdAt,
			payment.updatedAt,
		);

const findPayment = async (db: D1Database, sql: string, value: string): Promise<TPaymentRecord | null> => {
	const row = await db.prepare(sql).bind(value).first<TPaymentRow>();
	return row === null ? null : toRecord(row);
};

export const findPaymentById = (db: D1Database, id: string): Promise<TPaymentRecord | null> =>
	findPayment(db, "SELECT * FROM payments WHERE id = ?", id);

export const findPaymentByRef = (db: D1Database, ref: string): Promise<TPaymentRecord | null> =>
	findPayment(db, "SELECT * FROM payments WHERE provider_ref = ?", ref);

export const findLatestPayment = (db: D1Database, bookingId: string): Promise<TPaymentRecord | null> =>
	findPayment(
		db,
		"SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
		bookingId,
	);

export const paymentStatusStatement = (
	db: D1Database,
	paymentId: string,
	allowedFrom: readonly TPaymentStatus[],
	to: TPaymentStatus,
	paidAt: number | null,
	now: number,
): D1PreparedStatement =>
	db
		.prepare(
			`UPDATE payments SET status = ?, paid_at = COALESCE(?, paid_at), updated_at = ? WHERE id = ? AND status IN (${placeholders(A.length(allowedFrom))})`,
		)
		.bind(to, paidAt, now, paymentId, ...allowedFrom);

export const recordEvent = async (
	db: D1Database,
	event: TWebhookEvent,
	paymentId: string,
	now: number,
): Promise<TEventRecord> => {
	const inserted = await db
		.prepare(
			"INSERT INTO payment_events (event_id, payment_id, type, occurred_at, received_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (event_id) DO NOTHING",
		)
		.bind(event.id, paymentId, event.type, event.created * SECOND_MS, now)
		.run();
	if (inserted.meta.changes > 0) {
		return { isNew: true, processed: false };
	}
	const existing = await db
		.prepare("SELECT processed_at FROM payment_events WHERE event_id = ?")
		.bind(event.id)
		.first<{ processed_at: number | null }>();
	return { isNew: false, processed: existing?.processed_at !== null && existing?.processed_at !== undefined };
};

export const eventProcessedStatement = (
	db: D1Database,
	eventId: string,
	result: string,
	now: number,
): D1PreparedStatement =>
	db
		.prepare("UPDATE payment_events SET result = ?, processed_at = ? WHERE event_id = ?")
		.bind(result, now, eventId);
