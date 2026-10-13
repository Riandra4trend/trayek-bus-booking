import { describe, expect, it } from "vitest";
import {
	fullBucket,
	msUntilToken,
	refill,
	spend,
	type TBucketRate,
	wholeTokens,
} from "../../src/admission/token-bucket";
import { MINUTE_MS, SECOND_MS } from "../../src/platform/time";

const RATE: TBucketRate = { ratePerMinute: 60, burst: 10 };
const START = Date.parse("2026-10-17T00:00:00Z");

describe("token bucket", () => {
	it("starts full so the first burst of riders is admitted at once", () => {
		expect(fullBucket(RATE, START)).toEqual({ tokens: 10, refilledAt: START });
	});

	it("refills at the configured rate and never above the burst size", () => {
		const empty = spend(fullBucket(RATE, START), 10);
		expect(wholeTokens(refill(empty, RATE, START + 3 * SECOND_MS))).toBe(3);
		expect(refill(empty, RATE, START + 10 * MINUTE_MS).tokens).toBe(10);
	});

	it("keeps fractional tokens between refills", () => {
		const empty = spend(fullBucket(RATE, START), 10);
		const partly = refill(empty, RATE, START + 1500);
		expect(wholeTokens(partly)).toBe(1);
		expect(partly.tokens).toBeCloseTo(1.5);
		expect(wholeTokens(refill(partly, RATE, START + 2000))).toBe(2);
	});

	it("ignores a clock that moves backwards instead of minting tokens", () => {
		const empty = spend(fullBucket(RATE, START), 10);
		expect(refill(empty, RATE, START - MINUTE_MS)).toEqual({ tokens: 0, refilledAt: START });
	});

	it("caps a bucket immediately when the operator lowers the burst", () => {
		expect(refill(fullBucket(RATE, START), { ratePerMinute: 60, burst: 4 }, START).tokens).toBe(4);
	});

	it("estimates when the nth waiting rider gets a token", () => {
		const empty = spend(fullBucket(RATE, START), 10);
		expect(msUntilToken(empty, RATE, 1)).toBe(SECOND_MS);
		expect(msUntilToken(empty, RATE, 30)).toBe(30 * SECOND_MS);
		expect(msUntilToken(fullBucket(RATE, START), RATE, 4)).toBe(0);
	});
});
