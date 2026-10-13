import {
	BOOKING_STATUS,
	CHECK_IN_RESULT,
	ERROR_CODE,
	type TCheckInInput,
	type TCheckInResponse,
} from "@trayek/contracts";
import { match } from "ts-pattern";
import { findBookingById } from "../bookings/booking-repo";
import { loadTrip, tripStop } from "../catalogue/trip-view";
import { appError, ensure, required } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { toEpochSeconds } from "../platform/time";
import { LOG_EVENT } from "../shared/log-events";
import { ticketKeys } from "./ticket-keys";
import { findTicket, markBoarded, type TTicketWithContact } from "./ticket-repo";
import { TICKET_STATUS } from "./ticket-status";
import { TOKEN_FAILURE, type TTokenFailure, verifyTicket } from "./ticket-token";

const failureCode = (
	failure: TTokenFailure,
): typeof ERROR_CODE.TICKET_EXPIRED | typeof ERROR_CODE.TICKET_INVALID =>
	match(failure)
		.with(TOKEN_FAILURE.EXPIRED, () => ERROR_CODE.TICKET_EXPIRED)
		.with(TOKEN_FAILURE.MALFORMED, TOKEN_FAILURE.SIGNATURE, () => ERROR_CODE.TICKET_INVALID)
		.exhaustive();

const response = async (
	deps: TRequestDeps,
	ticket: TTicketWithContact,
	result: TCheckInResponse["result"],
	boardedAt: number,
): Promise<TCheckInResponse> => {
	const trip = await loadTrip(deps.env.DB, ticket.tripId);
	return {
		result,
		ticketId: ticket.id,
		bookingCode: ticket.bookingCode,
		seat: ticket.seat,
		passengerName: ticket.passengerName,
		fromName: tripStop(trip, ticket.fromSeq).stopName,
		toName: tripStop(trip, ticket.toSeq).stopName,
		boardedAt,
	};
};

export const checkIn = async (deps: TRequestDeps, input: TCheckInInput): Promise<TCheckInResponse> => {
	const keys = await ticketKeys(deps.env.TICKET_SIGNING_JWK);
	const verification = await verifyTicket(keys.publicKey, input.token, toEpochSeconds(deps.now));
	if (!verification.ok) {
		deps.logger.info(LOG_EVENT.CHECK_IN_REJECTED, { reason: verification.failure });
		throw appError(failureCode(verification.failure));
	}
	const claims = verification.claims;
	const ticket = required(await findTicket(deps.env.DB, claims.tid), ERROR_CODE.TICKET_INVALID);
	ensure(ticket.tripId === claims.trp && ticket.seat === claims.seat, ERROR_CODE.TICKET_INVALID);
	ensure(claims.trp === input.tripId, ERROR_CODE.TICKET_WRONG_TRIP);
	const booking = await findBookingById(deps.env.DB, ticket.bookingId);
	ensure(
		ticket.status === TICKET_STATUS.ACTIVE && booking?.status === BOOKING_STATUS.CONFIRMED,
		ERROR_CODE.TICKET_NOT_ACTIVE,
	);
	if (ticket.boardedAt !== null) {
		deps.logger.info(LOG_EVENT.CHECK_IN_REPEATED, { ticket_id: ticket.id });
		return response(deps, ticket, CHECK_IN_RESULT.ALREADY_BOARDED, ticket.boardedAt);
	}
	if (ticket.fromSeq !== input.stopSeq) {
		const trip = await loadTrip(deps.env.DB, ticket.tripId);
		throw appError(ERROR_CODE.TICKET_WRONG_STOP, {
			boardingStop: tripStop(trip, ticket.fromSeq).stopName,
			seat: ticket.seat,
		});
	}
	const marked = await markBoarded(deps.env.DB, ticket.id, input.stopSeq, deps.now);
	const current = marked
		? ticket
		: required(await findTicket(deps.env.DB, ticket.id), ERROR_CODE.TICKET_INVALID);
	const boardedAt = marked ? deps.now : (current.boardedAt ?? deps.now);
	deps.logger.info(marked ? LOG_EVENT.CHECK_IN_ACCEPTED : LOG_EVENT.CHECK_IN_REPEATED, {
		ticket_id: ticket.id,
	});
	return response(
		deps,
		current,
		marked ? CHECK_IN_RESULT.BOARDED : CHECK_IN_RESULT.ALREADY_BOARDED,
		boardedAt,
	);
};
