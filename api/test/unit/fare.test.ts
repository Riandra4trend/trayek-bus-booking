import { FARE_RULE, VEHICLE_CLASS } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { legLoadPercents } from "../../src/catalogue/search-service";
import { loadPercent, quoteFare, type TFareInput } from "../../src/pricing/fare";

const base: TFareInput = {
	legFares: [35000, 45000, 70000],
	fromSeq: 0,
	toSeq: 3,
	vehicleClass: VEHICLE_CLASS.SHUTTLE,
	legLoadPercents: [0, 0, 0],
	weekendUplift: false,
};

describe("quoteFare", () => {
	it("sums the leg fares of the requested segment only", () => {
		expect(quoteFare(base).amount).toBe(150000);
		expect(quoteFare({ ...base, fromSeq: 1, toSeq: 3 }).amount).toBe(115000);
		expect(quoteFare({ ...base, fromSeq: 0, toSeq: 1 }).amount).toBe(35000);
	});

	it("applies the class factor and rounds up to the next thousand rupiah", () => {
		const quote = quoteFare({ ...base, vehicleClass: VEHICLE_CLASS.SUITE, fromSeq: 0, toSeq: 1 });
		expect(quote.baseAmount).toBe(48000);
	});

	it("prices by the busiest leg inside the segment, not the whole trip", () => {
		const loads = [95, 20, 20];
		expect(quoteFare({ ...base, legLoadPercents: loads, fromSeq: 1, toSeq: 3 }).rule).toBe(
			FARE_RULE.STANDARD,
		);
		const nearFull = quoteFare({ ...base, legLoadPercents: loads, fromSeq: 0, toSeq: 2 });
		expect(nearFull.rule).toBe(FARE_RULE.NEAR_FULL);
		expect(nearFull.multiplierPercent).toBe(120);
		expect(nearFull.amount).toBe(96000);
	});

	it("moves into the busy tier at sixty percent load", () => {
		expect(quoteFare({ ...base, legLoadPercents: [59, 59, 59] }).rule).toBe(FARE_RULE.STANDARD);
		expect(quoteFare({ ...base, legLoadPercents: [60, 0, 0] }).rule).toBe(FARE_RULE.BUSY);
	});

	it("adds the weekend uplift but never passes the cap", () => {
		expect(quoteFare({ ...base, weekendUplift: true }).multiplierPercent).toBe(105);
		const capped = quoteFare({ ...base, weekendUplift: true, legLoadPercents: [90, 90, 90] });
		expect(capped.multiplierPercent).toBe(125);
	});
});

describe("loadPercent", () => {
	it("rounds to whole percent and handles empty capacity", () => {
		expect(loadPercent(1, 3)).toBe(33);
		expect(loadPercent(5, 0)).toBe(0);
	});
});

describe("legLoadPercents", () => {
	it("measures load against the seats that are actually for sale", () => {
		expect(legLoadPercents([{ sold: 6, held: 0, blocked: 0 }], 12)).toEqual([50]);
		expect(legLoadPercents([{ sold: 6, held: 0, blocked: 2 }], 12)).toEqual([60]);
		expect(legLoadPercents([{ sold: 5, held: 1, blocked: 2 }], 12)).toEqual([60]);
	});
});
