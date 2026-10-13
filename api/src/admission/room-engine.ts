import { A } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import type { TRoomStore } from "./room-store";
import type { TRoomStats, TRoomTicket, TRoomTicketState } from "./room-types";
import { msUntilToken, refill, spend, type TBucket, type TBucketRate, wholeTokens } from "./token-bucket";

export const admitWaiting = (store: TRoomStore, rate: TBucketRate, now: number): TBucket => {
	const bucket = refill(store.readBucket(rate, now), rate, now);
	const admitted = store.admitHead(wholeTokens(bucket), now);
	const next = spend(bucket, admitted);
	store.writeBucket(next);
	return next;
};

const stateOf = (
	store: TRoomStore,
	rate: TBucketRate,
	bucket: TBucket,
	ticket: TRoomTicket,
): TRoomTicketState =>
	match(ticket.admittedAt)
		.with(P.number, (admittedAt) => ({
			ticketId: ticket.ticketId,
			joinedAt: ticket.joinedAt,
			admittedAt,
			position: 0,
			waitMs: 0,
		}))
		.otherwise(() => {
			const position = store.positionOf(ticket.seq);
			return {
				ticketId: ticket.ticketId,
				joinedAt: ticket.joinedAt,
				admittedAt: null,
				position,
				waitMs: msUntilToken(bucket, rate, position),
			};
		});

export const ticketState = (
	store: TRoomStore,
	rate: TBucketRate,
	ticketId: string,
	now: number,
): TRoomTicketState | null => {
	const bucket = admitWaiting(store, rate, now);
	const ticket = store.readTicket(ticketId);
	return ticket === null ? null : stateOf(store, rate, bucket, ticket);
};

export const enterRoom = (
	store: TRoomStore,
	rate: TBucketRate,
	ticketId: string,
	now: number,
): TRoomTicketState => {
	const bucket = admitWaiting(store, rate, now);
	const admitNow = store.counts().waiting === 0 && wholeTokens(bucket) >= 1;
	store.insertTicket(ticketId, now, admitNow ? now : null, false);
	if (admitNow) {
		store.writeBucket(spend(bucket, 1));
		return { ticketId, joinedAt: now, admittedAt: now, position: 0, waitMs: 0 };
	}
	const position = store.counts().waiting;
	return {
		ticketId,
		joinedAt: now,
		admittedAt: null,
		position,
		waitMs: msUntilToken(bucket, rate, position),
	};
};

export const roomStats = (store: TRoomStore, rate: TBucketRate, now: number): TRoomStats => {
	const bucket = admitWaiting(store, rate, now);
	const counts = store.counts();
	return {
		waiting: counts.waiting,
		admitted: counts.admitted,
		tokens: wholeTokens(bucket),
		clearInMs: msUntilToken(bucket, rate, counts.waiting),
	};
};

export const surgeRoom = (
	store: TRoomStore,
	rate: TBucketRate,
	arrivals: number,
	now: number,
	ticketIdFor: (index: number) => string,
): TRoomStats => {
	admitWaiting(store, rate, now);
	A.forEach(
		A.makeWithIndex(arrivals, (index) => index),
		(index) => {
			store.insertTicket(ticketIdFor(index), now, null, true);
		},
	);
	return roomStats(store, rate, now);
};
