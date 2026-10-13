import { A } from "@mobily/ts-belt";
import type { TManifestEntry, TManifestStop, TTripStop } from "@trayek/contracts";
import { maskPhone } from "../platform/redact";

export type TManifestTicket = {
	id: string;
	bookingCode: string;
	seat: string;
	passengerName: string;
	contactPhone: string | null;
	fromSeq: number;
	toSeq: number;
	boardedAt: number | null;
};

const PLACEHOLDER = "-";

const entryOf = (stops: readonly TTripStop[], ticket: TManifestTicket): TManifestEntry => ({
	ticketId: ticket.id,
	bookingCode: ticket.bookingCode,
	seat: ticket.seat,
	passengerName: ticket.passengerName,
	phoneMasked: ticket.contactPhone === null ? PLACEHOLDER : maskPhone(ticket.contactPhone),
	fromName: A.get(stops, ticket.fromSeq)?.stopName ?? PLACEHOLDER,
	toName: A.get(stops, ticket.toSeq)?.stopName ?? PLACEHOLDER,
	boardedAt: ticket.boardedAt,
});

const bySeat = (entries: readonly TManifestEntry[]): readonly TManifestEntry[] =>
	A.sortBy(entries, (entry) => entry.seat.padStart(3, "0"));

export const buildManifest = (
	stops: readonly TTripStop[],
	tickets: readonly TManifestTicket[],
): readonly TManifestStop[] =>
	A.reduce(stops, { onboard: 0, rows: [] as readonly TManifestStop[] }, (state, stop) => {
		const boarding = A.filter(tickets, (ticket) => ticket.fromSeq === stop.seq);
		const alighting = A.filter(tickets, (ticket) => ticket.toSeq === stop.seq);
		const onboard = state.onboard + A.length(boarding) - A.length(alighting);
		const row: TManifestStop = {
			seq: stop.seq,
			stopName: stop.stopName,
			cityName: stop.cityName,
			at: stop.at,
			boarding: bySeat(A.map(boarding, (ticket) => entryOf(stops, ticket))),
			alighting: bySeat(A.map(alighting, (ticket) => entryOf(stops, ticket))),
			onboardAfter: onboard,
		};
		return { onboard, rows: [...state.rows, row] };
	}).rows;
