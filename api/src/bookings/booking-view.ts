import { A } from "@mobily/ts-belt";
import {
	BOOKING_STATUS,
	ERROR_CODE,
	HEADER,
	type TBooking,
	type TBookingStatus,
	type TPassenger,
	type TPayment,
} from "@trayek/contracts";
import type { TTripRecord } from "../catalogue/catalogue-repo";
import { loadTrip, tripStop } from "../catalogue/trip-view";
import { findLatestPayment } from "../payments/payment-repo";
import { toPaymentView } from "../payments/payment-view";
import { sha256Hex } from "../platform/encoding";
import { ensure, required } from "../platform/errors";
import type { TAppContext } from "../platform/http/types";
import { findBookingByCode, listPassengers, OPEN_STATUSES, type TBookingRecord } from "./booking-repo";

export const isOpen = (booking: TBookingRecord): boolean => A.includes(OPEN_STATUSES, booking.status);

export const effectiveStatus = (booking: TBookingRecord, now: number): TBookingStatus =>
	isOpen(booking) && booking.expiresAt <= now ? BOOKING_STATUS.EXPIRED : booking.status;

export const toBookingView = (
	booking: TBookingRecord,
	trip: TTripRecord,
	passengers: readonly TPassenger[],
	payment: TPayment | null,
	now: number,
): TBooking => ({
	code: booking.code,
	status: effectiveStatus(booking, now),
	tripId: trip.id,
	routeName: trip.routeName,
	vehicleClass: trip.vehicleClass,
	vehicleCode: trip.vehicleCode,
	from: tripStop(trip, booking.fromSeq),
	to: tripStop(trip, booking.toSeq),
	seats: booking.seats,
	amount: booking.amount,
	fareRule: booking.fareRule,
	expiresAt: booking.expiresAt,
	createdAt: booking.createdAt,
	confirmedAt: booking.confirmedAt,
	contact: booking.contact,
	passengers,
	payment,
	channel: booking.channel,
});

export const loadBookingView = async (
	db: D1Database,
	booking: TBookingRecord,
	now: number,
): Promise<TBooking> => {
	const [trip, passengers, payment] = await Promise.all([
		loadTrip(db, booking.tripId),
		listPassengers(db, booking.id),
		findLatestPayment(db, booking.id),
	]);
	return toBookingView(booking, trip, passengers, payment === null ? null : toPaymentView(payment, now), now);
};

export const loadAuthorizedBooking = async (c: TAppContext, code: string): Promise<TBookingRecord> => {
	const booking = required(await findBookingByCode(c.env.DB, code), ERROR_CODE.BOOKING_NOT_FOUND);
	const token = c.req.header(HEADER.BOOKING_TOKEN) ?? "";
	ensure(token.length > 0 && (await sha256Hex(token)) === booking.accessHash, ERROR_CODE.BOOKING_FORBIDDEN);
	return booking;
};
