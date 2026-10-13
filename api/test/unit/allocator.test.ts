import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { allocateSeats } from "../../src/inventory/allocator";
import { segmentMask } from "../../src/inventory/bitmask";
import type { TSeatOccupancy } from "../../src/inventory/types";

const seats = (labels: readonly string[], soldLabels: readonly string[] = []): readonly TSeatOccupancy[] =>
	A.mapWithIndex(labels, (position, label) => ({
		label,
		position,
		blocked: false,
		sales: A.includes(soldLabels, label) ? [{ ref: `sale-${label}`, legMask: segmentMask(0, 2) }] : [],
		holds: [],
	}));

describe("allocateSeats", () => {
	const layout = ["1A", "1B", "1C", "2A", "2B", "2C"];

	it("keeps the preferred seats when they are still free", () => {
		const result = allocateSeats({
			seats: seats(layout),
			requestMask: segmentMask(0, 2),
			count: 2,
			preferred: ["2B", "2C"],
			excludeHoldId: null,
		});
		expect(result).toEqual(["2B", "2C"]);
	});

	it("moves a group to one row when a preferred seat is taken", () => {
		const result = allocateSeats({
			seats: seats(layout, ["1A"]),
			requestMask: segmentMask(0, 2),
			count: 2,
			preferred: ["1A", "1B"],
			excludeHoldId: null,
		});
		expect(result).toEqual(["1B", "1C"]);
	});

	it("uses seats freed on the requested legs only", () => {
		const result = allocateSeats({
			seats: seats(layout, ["1A", "1B", "1C"]),
			requestMask: segmentMask(2, 3),
			count: 3,
			preferred: [],
			excludeHoldId: null,
		});
		expect(result).toEqual(["1A", "1B", "1C"]);
	});

	it("returns null when not enough seats are free", () => {
		const result = allocateSeats({
			seats: seats(layout, layout),
			requestMask: segmentMask(1, 2),
			count: 1,
			preferred: [],
			excludeHoldId: null,
		});
		expect(result).toBeNull();
	});
});
