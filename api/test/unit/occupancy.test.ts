import { A } from "@mobily/ts-belt";
import { SEAT_STATE } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { segmentMask } from "../../src/inventory/bitmask";
import {
	countFree,
	findConflicts,
	isResold,
	legLoads,
	occupyingRefs,
	seatStateFor,
	unknownLabels,
} from "../../src/inventory/occupancy";
import type { TSeatOccupancy } from "../../src/inventory/types";

const seat = (label: string, overrides: Partial<TSeatOccupancy> = {}): TSeatOccupancy => ({
	label,
	position: 0,
	blocked: false,
	sales: [],
	holds: [],
	...overrides,
});

describe("seatStateFor", () => {
	const soldAtoB = seat("1A", { sales: [{ ref: "sale-1", legMask: segmentMask(0, 1) }] });

	it("shows a seat sold from A to B as sold on that leg and available from B to D", () => {
		expect(seatStateFor(soldAtoB, segmentMask(0, 1), null)).toBe(SEAT_STATE.SOLD);
		expect(seatStateFor(soldAtoB, segmentMask(1, 3), null)).toBe(SEAT_STATE.AVAILABLE);
		expect(seatStateFor(soldAtoB, segmentMask(0, 3), null)).toBe(SEAT_STATE.SOLD);
	});

	it("separates the viewer's own hold from holds by other riders", () => {
		const held = seat("1B", { holds: [{ ref: "hold-mine", legMask: segmentMask(1, 2) }] });
		expect(seatStateFor(held, segmentMask(1, 2), "hold-mine")).toBe(SEAT_STATE.YOURS);
		expect(seatStateFor(held, segmentMask(1, 2), "hold-other")).toBe(SEAT_STATE.HELD);
		expect(seatStateFor(held, segmentMask(2, 3), null)).toBe(SEAT_STATE.AVAILABLE);
	});

	it("puts blocked before every other state", () => {
		const blocked = seat("1C", { blocked: true, sales: [{ ref: "x", legMask: 1 }] });
		expect(seatStateFor(blocked, segmentMask(2, 3), null)).toBe(SEAT_STATE.BLOCKED);
	});
});

describe("findConflicts", () => {
	it("reports each conflicting seat with its reason", () => {
		const seats = [
			seat("1A", { sales: [{ ref: "s", legMask: segmentMask(0, 2) }] }),
			seat("1B", { holds: [{ ref: "h", legMask: segmentMask(1, 3) }] }),
			seat("1C", { blocked: true }),
			seat("2A"),
		];
		expect(findConflicts(seats, ["1A", "1B", "1C", "2A"], segmentMask(1, 2), null)).toEqual([
			{ seat: "1A", reason: SEAT_STATE.SOLD },
			{ seat: "1B", reason: SEAT_STATE.HELD },
			{ seat: "1C", reason: SEAT_STATE.BLOCKED },
		]);
		expect(findConflicts(seats, ["1B"], segmentMask(1, 2), "h")).toEqual([]);
	});

	it("lists labels that do not exist on the vehicle", () => {
		expect(unknownLabels([seat("1A")], ["1A", "9D"])).toEqual(["9D"]);
	});
});

describe("legLoads and resale", () => {
	it("counts sold, held and blocked seats per leg and spots resold seats", () => {
		const seats = [
			seat("1A", {
				sales: [
					{ ref: "a", legMask: segmentMask(0, 1) },
					{ ref: "b", legMask: segmentMask(1, 3) },
				],
			}),
			seat("1B", { holds: [{ ref: "h", legMask: segmentMask(2, 3) }] }),
			seat("1C"),
			seat("2A", { blocked: true }),
		];
		expect(legLoads(seats, 3)).toEqual([
			{ sold: 1, held: 0, blocked: 1 },
			{ sold: 1, held: 0, blocked: 1 },
			{ sold: 1, held: 1, blocked: 1 },
		]);
		expect(countFree(seats, segmentMask(0, 3))).toBe(1);
		expect(isResold(A.getUnsafe(seats, 0))).toBe(true);
		expect(isResold(A.getUnsafe(seats, 1))).toBe(false);
	});

	it("names every sale and live hold that occupies a seat", () => {
		const occupied = seat("3B", {
			sales: [{ ref: "sale-1", legMask: segmentMask(0, 1) }],
			holds: [{ ref: "hold-2", legMask: segmentMask(2, 3) }],
		});
		expect(occupyingRefs(occupied)).toEqual(["sale-1", "hold-2"]);
		expect(occupyingRefs(seat("3C"))).toEqual([]);
	});
});
