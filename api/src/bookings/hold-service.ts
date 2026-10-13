import { A } from "@mobily/ts-belt";
import {
	BOOKING_STATUS,
	ERROR_CODE,
	type THoldCreated,
	type THoldInput,
	TRIP_STATUS,
} from "@trayek/contracts";
import { match } from "ts-pattern";
import type { TTripRecord } from "../catalogue/catalogue-repo";
import { quoteFor } from "../catalogue/search-service";
import { isOnSale, loadTrip } from "../catalogue/trip-view";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import type { THoldResult } from "../inventory/types";
import { sha256Hex } from "../platform/encoding";
import { appError, ensure } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { ID_PREFIX, newAccessToken, newBookingCode, newId } from "../platform/ids";
import { LOG_EVENT } from "../shared/log-events";
import { insertBooking, type TBookingRecord } from "./booking-repo";
import { toBookingView } from "./booking-view";

type THoldRejection = Extract<THoldResult, { ok: false }>;

const rejectionError = (result: THoldRejection): Error =>
	match(result.code)
		.with(ERROR_CODE.SEAT_UNAVAILABLE, () =>
			appError(ERROR_CODE.SEAT_UNAVAILABLE, { conflicts: result.conflicts }),
		)
		.with(ERROR_CODE.UNKNOWN_SEAT, () => appError(ERROR_CODE.UNKNOWN_SEAT, { seats: result.unknownSeats }))
		.otherwise((code) => appError(code));

export const holdTripSeats = async (
	deps: TRequestDeps,
	trip: TTripRecord,
	input: THoldInput,
): Promise<THoldCreated> => {
	ensure(trip.status === TRIP_STATUS.SCHEDULED, ERROR_CODE.TRIP_CLOSED);
	ensure(input.fromSeq < input.toSeq && input.toSeq <= trip.legCount, ERROR_CODE.INVALID_SEGMENT);
	ensure(isOnSale(trip, input.fromSeq, deps.now), ERROR_CODE.TRIP_CLOSED);
	const config = inventoryConfig(trip);
	const stub = inventoryStub(deps.env, trip.id);
	const holdId = newId(ID_PREFIX.HOLD);
	const result = await stub.hold(config, {
		holdId,
		fromSeq: input.fromSeq,
		toSeq: input.toSeq,
		seats: input.seats,
		ttlMs: deps.config.holdTtlMs,
		now: deps.now,
	});
	if (!result.ok) {
		deps.logger.info(LOG_EVENT.HOLD_REJECTED, { trip_id: trip.id, code: result.code });
		throw rejectionError(result);
	}
	const fare = quoteFor(trip, input.fromSeq, input.toSeq, result.legLoadsBefore, result.seatCount);
	const accessToken = newAccessToken();
	const booking: TBookingRecord = {
		id: newId(ID_PREFIX.BOOKING),
		code: newBookingCode(),
		tripId: trip.id,
		holdId,
		fromSeq: input.fromSeq,
		toSeq: input.toSeq,
		seats: result.seats,
		status: BOOKING_STATUS.HELD,
		amount: fare.amount * A.length(result.seats),
		fareRule: fare.rule,
		channel: input.channel,
		accessHash: await sha256Hex(accessToken),
		contact: null,
		createdAt: deps.now,
		expiresAt: result.expiresAt,
		confirmedAt: null,
		updatedAt: deps.now,
	};
	try {
		await insertBooking(deps.env.DB, booking);
	} catch (error) {
		deps.logger.error(LOG_EVENT.HOLD_ROLLBACK, { trip_id: trip.id, hold_id: holdId, error });
		await stub.release(config, holdId);
		throw error;
	}
	deps.logger.info(LOG_EVENT.HOLD_CREATED, {
		trip_id: trip.id,
		booking_code: booking.code,
		seat_count: A.length(booking.seats),
		from_seq: booking.fromSeq,
		to_seq: booking.toSeq,
	});
	return { booking: toBookingView(booking, trip, [], null, deps.now), accessToken };
};

export const createHold = async (
	deps: TRequestDeps,
	tripId: string,
	input: THoldInput,
): Promise<THoldCreated> => holdTripSeats(deps, await loadTrip(deps.env.DB, tripId), input);

export const releaseBookingHold = async (deps: TRequestDeps, booking: TBookingRecord): Promise<void> => {
	const trip = await loadTrip(deps.env.DB, booking.tripId);
	await inventoryStub(deps.env, trip.id).release(inventoryConfig(trip), booking.holdId);
	deps.logger.info(LOG_EVENT.HOLD_RELEASED, { booking_code: booking.code });
};
