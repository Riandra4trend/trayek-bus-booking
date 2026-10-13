import { A } from "@mobily/ts-belt";
import { CONFIRM_OUTCOME, ERROR_CODE, SEAT_STATE } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { overlaps, segmentMask } from "../../src/inventory/bitmask";
import { holdRequest, stateIn, tripInventory } from "../helpers/inventory";

describe("TripInventory holds", () => {
	it("resells a seat from B to D after it was sold from A to B", async () => {
		const { config, stub } = tripInventory();
		expect((await stub.hold(config, holdRequest("h1", 0, 1, ["1A"]))).ok).toBe(true);
		expect(await stub.confirm(config, "h1", Date.now())).toEqual({
			outcome: CONFIRM_OUTCOME.CONFIRMED,
			seats: ["1A"],
		});
		expect((await stub.hold(config, holdRequest("h2", 1, 3, ["1A"]))).ok).toBe(true);
		const overlapping = await stub.hold(config, holdRequest("h3", 0, 2, ["1A"]));
		expect(overlapping).toMatchObject({
			ok: false,
			code: ERROR_CODE.SEAT_UNAVAILABLE,
			conflicts: [{ seat: "1A", reason: SEAT_STATE.SOLD }],
		});
	});

	it("rejects unknown seats and invalid segments without holding anything", async () => {
		const { config, stub } = tripInventory();
		expect(await stub.hold(config, holdRequest("bad-seat", 0, 1, ["9Z"]))).toMatchObject({
			ok: false,
			code: ERROR_CODE.UNKNOWN_SEAT,
			unknownSeats: ["9Z"],
		});
		expect(await stub.hold(config, holdRequest("bad-leg", 2, 1, ["1A"]))).toMatchObject({
			ok: false,
			code: ERROR_CODE.INVALID_SEGMENT,
		});
		const summary = await stub.summary(config, 0, 3, Date.now(), null);
		expect(summary?.available).toBe(12);
	});

	it("holds all requested seats or none of them", async () => {
		const { config, stub } = tripInventory();
		expect((await stub.hold(config, holdRequest("first", 0, 3, ["2B"]))).ok).toBe(true);
		const mixed = await stub.hold(config, holdRequest("second", 0, 3, ["2A", "2B"]));
		expect(mixed).toMatchObject({ ok: false, conflicts: [{ seat: "2B", reason: SEAT_STATE.HELD }] });
		const summary = await stub.summary(config, 0, 3, Date.now(), null);
		expect(stateIn(summary, "2A")).toBe(SEAT_STATE.AVAILABLE);
	});

	it("lets exactly one of many concurrent holds on the same seat and legs win", async () => {
		const { config, stub } = tripInventory();
		const attempts = await Promise.all(
			A.makeWithIndex(30, (index) => stub.hold(config, holdRequest(`race-${index}`, 0, 2, ["3B"]))),
		);
		expect(A.filter(attempts, (attempt) => attempt.ok)).toHaveLength(1);
	});

	it("never lets concurrent holds over overlapping legs both succeed", async () => {
		const { config, stub } = tripInventory(5);
		const segments = A.makeWithIndex(40, (index) => {
			const fromSeq = index % 5;
			const toSeq = Math.min(5, fromSeq + 1 + ((index * 7) % 3));
			return [fromSeq, toSeq] as const;
		});
		const results = await Promise.all(
			A.mapWithIndex(segments, (index, [fromSeq, toSeq]) =>
				stub.hold(config, holdRequest(`mix-${index}`, fromSeq, toSeq, ["4C"])),
			),
		);
		const winners = A.filterMap(A.zip(segments, results), ([[fromSeq, toSeq], result]) =>
			result.ok ? segmentMask(fromSeq, toSeq) : undefined,
		);
		expect(A.length(winners)).toBeGreaterThan(1);
		A.forEachWithIndex(winners, (index, mask) => {
			A.forEach(A.drop(winners, index + 1), (other) => {
				expect(overlaps(mask, other)).toBe(false);
			});
		});
	});

	it("refuses holds on a blocked seat on every leg until it is unblocked", async () => {
		const { config, stub } = tripInventory();
		expect(await stub.block(config, "2C", true, Date.now())).toEqual({ ok: true, seat: "2C", blocked: true });
		expect(await stub.hold(config, holdRequest("b1", 2, 3, ["2C"]))).toMatchObject({
			ok: false,
			conflicts: [{ seat: "2C", reason: SEAT_STATE.BLOCKED }],
		});
		expect(stateIn(await stub.summary(config, 0, 1, Date.now(), null), "2C")).toBe(SEAT_STATE.BLOCKED);
		await stub.block(config, "2C", false, Date.now());
		expect((await stub.hold(config, holdRequest("b2", 2, 3, ["2C"]))).ok).toBe(true);
		expect(await stub.block(config, "2C", true, Date.now())).toEqual({
			ok: false,
			code: ERROR_CODE.SEAT_OCCUPIED,
			refs: ["b2"],
		});
	});
});
