import { describe, expect, it } from "vitest";
import {
	fullMask,
	isValidSegment,
	legCountOf,
	legsOf,
	MAX_LEGS,
	overlaps,
	segmentMask,
	unionOf,
} from "../../src/inventory/bitmask";

describe("segmentMask", () => {
	it("sets one bit per leg between the boarding and alighting stop", () => {
		expect(segmentMask(0, 1)).toBe(0b1);
		expect(segmentMask(0, 3)).toBe(0b111);
		expect(segmentMask(1, 3)).toBe(0b110);
		expect(segmentMask(2, 5)).toBe(0b11100);
	});

	it("covers the whole trip with the full mask", () => {
		expect(fullMask(5)).toBe(0b11111);
		expect(legCountOf(fullMask(5), 5)).toBe(5);
	});

	it("stays positive at the maximum supported number of legs", () => {
		expect(fullMask(MAX_LEGS)).toBe(2 ** MAX_LEGS - 1);
		expect(segmentMask(MAX_LEGS - 1, MAX_LEGS)).toBe(2 ** (MAX_LEGS - 1));
	});
});

describe("overlaps", () => {
	it("lets a seat sold from A to B be sold again from B to D", () => {
		expect(overlaps(segmentMask(0, 1), segmentMask(1, 3))).toBe(false);
	});

	it("detects any shared leg", () => {
		expect(overlaps(segmentMask(0, 2), segmentMask(1, 3))).toBe(true);
		expect(overlaps(segmentMask(1, 2), segmentMask(0, 3))).toBe(true);
	});

	it("never reports an overlap for disjoint segments on any trip length", () => {
		for (let legCount = 2; legCount <= 8; legCount += 1) {
			for (let cut = 1; cut < legCount; cut += 1) {
				expect(overlaps(segmentMask(0, cut), segmentMask(cut, legCount))).toBe(false);
			}
		}
	});
});

describe("isValidSegment", () => {
	it("accepts boarding before alighting within the trip", () => {
		expect(isValidSegment(0, 3, 3)).toBe(true);
		expect(isValidSegment(2, 3, 3)).toBe(true);
	});

	it("rejects reversed, empty, out of range and fractional segments", () => {
		expect(isValidSegment(2, 2, 3)).toBe(false);
		expect(isValidSegment(3, 1, 3)).toBe(false);
		expect(isValidSegment(0, 4, 3)).toBe(false);
		expect(isValidSegment(-1, 2, 3)).toBe(false);
		expect(isValidSegment(0.5, 2, 3)).toBe(false);
		expect(isValidSegment(0, 2, MAX_LEGS + 1)).toBe(false);
	});
});

describe("unionOf and legsOf", () => {
	it("combines masks and lists their legs", () => {
		const combined = unionOf([segmentMask(0, 1), segmentMask(3, 4)]);
		expect(legsOf(combined, 5)).toEqual([0, 3]);
		expect(unionOf([])).toBe(0);
	});
});
