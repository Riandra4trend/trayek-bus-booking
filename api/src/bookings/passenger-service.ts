import { A } from "@mobily/ts-belt";
import { BOOKING_STATUS, ERROR_CODE, type TBooking, type TPassengersInput } from "@trayek/contracts";
import { ensure } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { LOG_EVENT } from "../shared/log-events";
import { findBookingById, OPEN_STATUSES, savePassengerDetails, type TBookingRecord } from "./booking-repo";
import { transitionBooking } from "./booking-status-repo";
import { effectiveStatus, isOpen, loadBookingView } from "./booking-view";
import { releaseBookingHold } from "./hold-service";

const sameSeats = (left: readonly string[], right: readonly string[]): boolean =>
	A.length(left) === A.length(right) && A.every(left, (seat) => A.includes(right, seat));

export const ensureOpenBooking = (booking: TBookingRecord, now: number): void => {
	ensure(isOpen(booking), ERROR_CODE.BOOKING_NOT_EDITABLE);
	ensure(effectiveStatus(booking, now) !== BOOKING_STATUS.EXPIRED, ERROR_CODE.HOLD_EXPIRED);
};

export const savePassengers = async (
	deps: TRequestDeps,
	booking: TBookingRecord,
	input: TPassengersInput,
): Promise<TBooking> => {
	ensureOpenBooking(booking, deps.now);
	ensure(
		sameSeats(
			A.map(input.passengers, (passenger) => passenger.seat),
			booking.seats,
		),
		ERROR_CODE.PASSENGERS_MISMATCH,
	);
	await savePassengerDetails(deps.env.DB, booking.id, input.contact, input.passengers, deps.now);
	deps.logger.info(LOG_EVENT.BOOKING_PASSENGERS_SAVED, {
		booking_code: booking.code,
		passenger_count: A.length(input.passengers),
	});
	const updated = await findBookingById(deps.env.DB, booking.id);
	return loadBookingView(deps.env.DB, updated ?? booking, deps.now);
};

export const cancelBooking = async (deps: TRequestDeps, booking: TBookingRecord): Promise<TBooking> => {
	ensure(isOpen(booking), ERROR_CODE.BOOKING_NOT_EDITABLE);
	await transitionBooking(deps.env.DB, booking.id, OPEN_STATUSES, BOOKING_STATUS.CANCELLED, deps.now);
	await releaseBookingHold(deps, booking);
	const updated = await findBookingById(deps.env.DB, booking.id);
	return loadBookingView(deps.env.DB, updated ?? booking, deps.now);
};
