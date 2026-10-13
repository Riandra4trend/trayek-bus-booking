import { A } from "@mobily/ts-belt";
import { BOOKING_STATUS, ERROR_CODE, type TTicket, type TTicketsResponse } from "@trayek/contracts";
import type { TBookingRecord } from "../bookings/booking-repo";
import { loadBookingView } from "../bookings/booking-view";
import type { TTripRecord } from "../catalogue/catalogue-repo";
import { loadTrip, tripStop } from "../catalogue/trip-view";
import { ensure } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { HOUR_MS, toEpochSeconds } from "../platform/time";
import { ticketKeys } from "./ticket-keys";
import { listBookingTickets, type TTicketRecord } from "./ticket-repo";
import { signTicket, TICKET_TOKEN_VERSION } from "./ticket-token";

export const TICKET_GRACE_MS = 12 * HOUR_MS;

const toTicketView = async (
	privateKey: CryptoKey,
	trip: TTripRecord,
	bookingCode: string,
	ticket: TTicketRecord,
): Promise<TTicket> => {
	const to = tripStop(trip, ticket.toSeq);
	const token = await signTicket(privateKey, {
		v: TICKET_TOKEN_VERSION,
		tid: ticket.id,
		trp: trip.id,
		seat: ticket.seat,
		f: ticket.fromSeq,
		t: ticket.toSeq,
		exp: toEpochSeconds(to.at + TICKET_GRACE_MS),
	});
	return {
		id: ticket.id,
		bookingCode,
		seat: ticket.seat,
		passengerName: ticket.passengerName,
		tripId: trip.id,
		routeName: trip.routeName,
		vehicleCode: trip.vehicleCode,
		from: tripStop(trip, ticket.fromSeq),
		to,
		token,
		boardedAt: ticket.boardedAt,
	};
};

export const listTickets = async (deps: TRequestDeps, booking: TBookingRecord): Promise<TTicketsResponse> => {
	ensure(booking.status === BOOKING_STATUS.CONFIRMED, ERROR_CODE.TICKETS_NOT_ISSUED);
	const keys = await ticketKeys(deps.env.TICKET_SIGNING_JWK);
	const [trip, tickets, view] = await Promise.all([
		loadTrip(deps.env.DB, booking.tripId),
		listBookingTickets(deps.env.DB, booking.id),
		loadBookingView(deps.env.DB, booking, deps.now),
	]);
	const views = await Promise.all(
		A.map(tickets, (ticket) => toTicketView(keys.privateKey, trip, booking.code, ticket)),
	);
	return { booking: view, tickets: views };
};
