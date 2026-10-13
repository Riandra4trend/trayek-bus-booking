import { A } from "@mobily/ts-belt";
import {
	BOOKING_STATUS,
	CONFIRM_OUTCOME,
	type TBookingStatus,
	type TConfirmOutcome,
	type TPassenger,
} from "@trayek/contracts";
import { loadTrip } from "../catalogue/trip-view";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import type { TRequestDeps } from "../platform/http/types";
import { ID_PREFIX, newId } from "../platform/ids";
import { LOG_EVENT } from "../shared/log-events";
import { insertTicketStatement } from "../tickets/ticket-repo";
import { TICKET_STATUS } from "../tickets/ticket-status";
import {
	listPassengers,
	OPEN_STATUSES,
	passengerStatements,
	placeholders,
	type TBookingRecord,
} from "./booking-repo";
import { transitionStatement } from "./booking-status-repo";

export const CONFIRMABLE_STATUSES: readonly TBookingStatus[] = [
	...OPEN_STATUSES,
	BOOKING_STATUS.EXPIRED,
	BOOKING_STATUS.CANCELLED,
];

const reseat = (
	passengers: readonly TPassenger[],
	seats: readonly string[],
	fallbackName: string,
): readonly TPassenger[] =>
	A.mapWithIndex(seats, (index, seat) => ({ seat, name: A.get(passengers, index)?.name ?? fallbackName }));

const confirmedStatements = (
	db: D1Database,
	booking: TBookingRecord,
	passengers: readonly TPassenger[],
	now: number,
): readonly D1PreparedStatement[] => [
	db
		.prepare(
			`UPDATE bookings SET status = ?, seats = ?, confirmed_at = COALESCE(confirmed_at, ?), updated_at = ? WHERE id = ? AND status IN (${placeholders(A.length(CONFIRMABLE_STATUSES))})`,
		)
		.bind(
			BOOKING_STATUS.CONFIRMED,
			JSON.stringify(A.map(passengers, (p) => p.seat)),
			now,
			now,
			booking.id,
			...CONFIRMABLE_STATUSES,
		),
	...passengerStatements(db, booking.id, passengers),
	...A.map(passengers, (passenger) =>
		insertTicketStatement(db, {
			id: newId(ID_PREFIX.TICKET),
			bookingId: booking.id,
			tripId: booking.tripId,
			seat: passenger.seat,
			passengerName: passenger.name,
			fromSeq: booking.fromSeq,
			toSeq: booking.toSeq,
			status: TICKET_STATUS.ACTIVE,
			issuedAt: now,
			boardedAt: null,
			boardedSeq: null,
		}),
	),
];

export type TConfirmPlan = {
	outcome: TConfirmOutcome;
	statements: readonly D1PreparedStatement[];
};

export const planConfirmation = async (
	deps: TRequestDeps,
	booking: TBookingRecord,
): Promise<TConfirmPlan> => {
	const db = deps.env.DB;
	const trip = await loadTrip(db, booking.tripId);
	const result = await inventoryStub(deps.env, trip.id).confirm(
		inventoryConfig(trip),
		booking.holdId,
		deps.now,
	);
	const outcome = result?.outcome ?? CONFIRM_OUTCOME.UNAVAILABLE;
	if (result === null || outcome === CONFIRM_OUTCOME.UNAVAILABLE) {
		deps.logger.warn(LOG_EVENT.BOOKING_REFUND_REQUIRED, { booking_code: booking.code });
		return {
			outcome: CONFIRM_OUTCOME.UNAVAILABLE,
			statements: [
				transitionStatement(db, booking.id, CONFIRMABLE_STATUSES, BOOKING_STATUS.REFUND_REQUIRED, deps.now),
			],
		};
	}
	const passengers = reseat(
		await listPassengers(db, booking.id),
		result.seats,
		booking.contact?.name ?? booking.code,
	);
	deps.logger.info(LOG_EVENT.BOOKING_CONFIRMED, { booking_code: booking.code, outcome });
	return { outcome, statements: confirmedStatements(db, booking, passengers, deps.now) };
};

export const planRelease = async (
	deps: TRequestDeps,
	booking: TBookingRecord,
): Promise<readonly D1PreparedStatement[]> => {
	const trip = await loadTrip(deps.env.DB, booking.tripId);
	await inventoryStub(deps.env, trip.id).release(inventoryConfig(trip), booking.holdId);
	return [transitionStatement(deps.env.DB, booking.id, OPEN_STATUSES, BOOKING_STATUS.EXPIRED, deps.now)];
};
