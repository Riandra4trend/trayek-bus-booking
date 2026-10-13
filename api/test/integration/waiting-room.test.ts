import { env } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import type { TRoomTicketState } from "../../src/admission/room-types";
import type { TBucketRate } from "../../src/admission/token-bucket";
import type { WaitingRoom } from "../../src/admission/waiting-room";
import { SECOND_MS } from "../../src/platform/time";

const T0 = Date.parse("2026-10-17T01:00:00Z");

const freshRoom = (): DurableObjectStub<WaitingRoom> =>
	env.WAITING_ROOM.get(env.WAITING_ROOM.idFromName(`room-${crypto.randomUUID()}`));

const enterInOrder = async (
	stub: DurableObjectStub<WaitingRoom>,
	rate: TBucketRate,
	ticketIds: readonly string[],
	now: number,
): Promise<readonly TRoomTicketState[]> =>
	A.reduce(ticketIds, Promise.resolve([] as readonly TRoomTicketState[]), async (previous, ticketId) => [
		...(await previous),
		await stub.enter(rate, ticketId, now),
	]);

describe("WaitingRoom admission", () => {
	it("admits the first burst at once and queues the rest in arrival order", async () => {
		const rate: TBucketRate = { ratePerMinute: 60, burst: 3 };
		const states = await enterInOrder(freshRoom(), rate, ["t1", "t2", "t3", "t4", "t5"], T0);
		expect(A.map(states, (state) => state.admittedAt)).toEqual([T0, T0, T0, null, null]);
		expect(A.map(states, (state) => state.position)).toEqual([0, 0, 0, 1, 2]);
		expect(A.map(states, (state) => state.waitMs)).toEqual([0, 0, 0, SECOND_MS, 2 * SECOND_MS]);
	});

	it("releases queued riders first in, first out as tokens refill", async () => {
		const stub = freshRoom();
		const rate: TBucketRate = { ratePerMinute: 60, burst: 1 };
		await enterInOrder(stub, rate, ["a", "b", "c"], T0);
		expect((await stub.ticket(rate, "c", T0 + SECOND_MS))?.position).toBe(1);
		expect((await stub.ticket(rate, "b", T0 + SECOND_MS))?.admittedAt).toBe(T0 + SECOND_MS);
		expect((await stub.ticket(rate, "c", T0 + 2 * SECOND_MS))?.admittedAt).toBe(T0 + 2 * SECOND_MS);
	});

	it("does not let a newcomer jump the queue when a token has just refilled", async () => {
		const stub = freshRoom();
		const rate: TBucketRate = { ratePerMinute: 60, burst: 2 };
		await enterInOrder(stub, rate, ["first", "second", "queued"], T0);
		const newcomer = await stub.enter(rate, "newcomer", T0 + 1500);
		expect(newcomer).toMatchObject({ admittedAt: null, position: 1 });
		expect((await stub.ticket(rate, "queued", T0 + 1500))?.admittedAt).toBe(T0 + 1500);
	});

	it("never admits more riders than the bucket holds when arrivals are concurrent", async () => {
		const stub = freshRoom();
		const rate: TBucketRate = { ratePerMinute: 1, burst: 5 };
		const states = await Promise.all(A.makeWithIndex(25, (index) => stub.enter(rate, `rush-${index}`, T0)));
		const admitted = A.filter(states, (state) => state.admittedAt !== null);
		const positions = A.sort(
			A.map(
				A.filter(states, (state) => state.admittedAt === null),
				(state) => state.position,
			),
			(left, right) => left - right,
		);
		expect(A.length(admitted)).toBe(5);
		expect(positions).toEqual(A.makeWithIndex(20, (index) => index + 1));
	});

	it("puts a rider who arrives during a surge behind the crowd and reports the backlog", async () => {
		const stub = freshRoom();
		const rate: TBucketRate = { ratePerMinute: 60, burst: 10 };
		const stats = await stub.surge(rate, 40, T0);
		expect(stats).toEqual({ waiting: 30, admitted: 10, tokens: 0, clearInMs: 30 * SECOND_MS });
		const rider = await stub.enter(rate, "rider", T0);
		expect(rider).toMatchObject({ admittedAt: null, position: 31, waitMs: 31 * SECOND_MS });
		expect(await stub.stats(rate, T0 + 10 * SECOND_MS)).toMatchObject({ waiting: 21, admitted: 20 });
	});

	it("answers null for a ticket it never issued", async () => {
		expect(await freshRoom().ticket({ ratePerMinute: 60, burst: 5 }, "unknown", T0)).toBeNull();
	});
});
