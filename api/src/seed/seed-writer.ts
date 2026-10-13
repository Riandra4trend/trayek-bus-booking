import { A } from "@mobily/ts-belt";
import { BOOKING_STATUS, PAYMENT_EVENT_TYPE, PAYMENT_STATUS, TRIP_STATUS } from "@trayek/contracts";
import { insertBookingStatement, passengerStatements } from "../bookings/booking-repo";
import { MOCK_PROVIDER } from "../payments/mock-provider";
import { eventProcessedStatement, insertPaymentStatement } from "../payments/payment-repo";
import { sha256Hex } from "../platform/encoding";
import { MINUTE_MS } from "../platform/time";
import { insertTicketStatement } from "../tickets/ticket-repo";
import { TICKET_STATUS } from "../tickets/ticket-status";
import { SEED_CITIES, SEED_ROUTES, SEED_STOPS } from "./seed-catalogue";
import type { TPlannedBooking } from "./seed-plan";

const SEED_ACCESS_SALT = "seeded-booking-without-access";
const BATCH_SIZE = 80;

export type TSeedTrip = {
	id: string;
	routeId: string;
	departsAt: number;
	serviceDate: string;
	vehicleCode: string;
};

export const catalogueStatements = (db: D1Database): readonly D1PreparedStatement[] => [
	...A.map(SEED_CITIES, (city) =>
		db
			.prepare("INSERT INTO cities (code, name, province) VALUES (?, ?, ?)")
			.bind(city.code, city.name, city.province),
	),
	...A.map(SEED_STOPS, (stop) =>
		db
			.prepare("INSERT INTO stops (code, city_code, name) VALUES (?, ?, ?)")
			.bind(stop.code, stop.cityCode, stop.name),
	),
	...A.flat(
		A.map(SEED_ROUTES, (route) => [
			db
				.prepare("INSERT INTO routes (id, code, name, vehicle_class, layout_code) VALUES (?, ?, ?, ?, ?)")
				.bind(route.id, route.code, route.name, route.vehicleClass, route.layoutCode),
			...A.mapWithIndex(route.stops, (seq, stop) =>
				db
					.prepare(
						"INSERT INTO route_stops (route_id, seq, stop_code, offset_minutes, fare_to_next) VALUES (?, ?, ?, ?, ?)",
					)
					.bind(route.id, seq, stop.stopCode, stop.offsetMinutes, stop.fareToNext),
			),
		]),
	),
];

export const tripStatement = (db: D1Database, trip: TSeedTrip): D1PreparedStatement =>
	db
		.prepare(
			"INSERT INTO trips (id, route_id, departs_at, service_date, vehicle_code, status) VALUES (?, ?, ?, ?, ?, ?)",
		)
		.bind(trip.id, trip.routeId, trip.departsAt, trip.serviceDate, trip.vehicleCode, TRIP_STATUS.SCHEDULED);

export const bookingStatements = async (
	db: D1Database,
	tripId: string,
	planned: TPlannedBooking,
): Promise<readonly D1PreparedStatement[]> => {
	const bookingId = `bkg-${planned.saleId}`;
	const paymentId = `pay-${planned.saleId}`;
	const passengers = A.mapWithIndex(planned.seats, (index, seat) => ({
		seat,
		name: A.get(planned.passengerNames, index) ?? planned.contact.name,
	}));
	return [
		insertBookingStatement(db, {
			id: bookingId,
			code: planned.code,
			tripId,
			holdId: planned.saleId,
			fromSeq: planned.fromSeq,
			toSeq: planned.toSeq,
			seats: planned.seats,
			status: BOOKING_STATUS.CONFIRMED,
			amount: planned.amount,
			fareRule: planned.fareRule,
			channel: planned.channel,
			accessHash: await sha256Hex(`${SEED_ACCESS_SALT}:${planned.saleId}`),
			contact: { name: planned.contact.name, phone: planned.contact.phone, email: planned.contact.email },
			createdAt: planned.createdAt,
			expiresAt: planned.createdAt + 10 * MINUTE_MS,
			confirmedAt: planned.confirmedAt,
			updatedAt: planned.confirmedAt,
		}),
		...passengerStatements(db, bookingId, passengers),
		insertPaymentStatement(db, {
			id: paymentId,
			bookingId,
			providerRef: `${MOCK_PROVIDER.REF_PREFIX}${paymentId}`,
			method: planned.method,
			status: PAYMENT_STATUS.PAID,
			amount: planned.amount,
			qrisPayload: null,
			vaNumber: null,
			bankName: null,
			expiresAt: planned.createdAt + 9 * MINUTE_MS,
			paidAt: planned.confirmedAt,
			createdAt: planned.createdAt,
			updatedAt: planned.confirmedAt,
		}),
		db
			.prepare(
				"INSERT INTO payment_events (event_id, payment_id, type, occurred_at, received_at) VALUES (?, ?, ?, ?, ?)",
			)
			.bind(
				`seed-${paymentId}`,
				paymentId,
				PAYMENT_EVENT_TYPE.PAID,
				planned.confirmedAt,
				planned.confirmedAt,
			),
		eventProcessedStatement(db, `seed-${paymentId}`, PAYMENT_STATUS.PAID, planned.confirmedAt),
		...A.map(passengers, (passenger) =>
			insertTicketStatement(db, {
				id: `tkt-${planned.saleId}-${passenger.seat}`,
				bookingId,
				tripId,
				seat: passenger.seat,
				passengerName: passenger.name,
				fromSeq: planned.fromSeq,
				toSeq: planned.toSeq,
				status: TICKET_STATUS.ACTIVE,
				issuedAt: planned.confirmedAt,
				boardedAt: planned.boardedAt,
				boardedSeq: planned.boardedAt === null ? null : planned.fromSeq,
			}),
		),
	];
};

export const runInBatches = async (
	db: D1Database,
	statements: readonly D1PreparedStatement[],
): Promise<void> => {
	const chunks = A.splitEvery(statements, BATCH_SIZE);
	await A.reduce(chunks, Promise.resolve(), async (previous, chunk) => {
		await previous;
		await db.batch([...chunk]);
	});
};
