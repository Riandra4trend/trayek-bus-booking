import type { TOperatorTrip } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { LIVE_STATUS, liveStatus, tripTotals } from "./use-operator-trips";

const trip = (overrides: Partial<TOperatorTrip>): TOperatorTrip =>
	({
		departsAt: 1_000,
		arrivesAt: 2_000,
		seatsTotal: 10,
		legs: [
			{ seq: 0, fromName: "A", toName: "B", sold: 5, held: 1, blocked: 0, capacity: 10 },
			{ seq: 1, fromName: "B", toName: "C", sold: 3, held: 0, blocked: 0, capacity: 10 },
		],
		revenue: 500_000,
		tickets: 6,
		boarded: 2,
		...overrides,
	}) as TOperatorTrip;

describe("operator trip helpers", () => {
	it("derives the live status from the departure and arrival times", () => {
		expect(liveStatus(trip({}), 500)).toBe(LIVE_STATUS.SCHEDULED);
		expect(liveStatus(trip({}), 1_500)).toBe(LIVE_STATUS.EN_ROUTE);
		expect(liveStatus(trip({}), 2_000)).toBe(LIVE_STATUS.COMPLETED);
	});

	it("totals revenue, boarding and seat-leg load across trips", () => {
		expect(tripTotals([trip({}), trip({ revenue: 250_000, boarded: 1 })])).toEqual({
			trips: 2,
			revenue: 750_000,
			tickets: 12,
			boarded: 3,
			loadPercent: 40,
		});
		expect(tripTotals([]).loadPercent).toBe(0);
	});
});
