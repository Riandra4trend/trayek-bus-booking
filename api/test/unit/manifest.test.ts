import { A } from "@mobily/ts-belt";
import type { TTripStop } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { buildManifest, type TManifestTicket } from "../../src/operator/manifest";

const stops: readonly TTripStop[] = [
	{ seq: 0, stopCode: "A", stopName: "Terminal A", cityName: "Kota A", at: 0 },
	{ seq: 1, stopCode: "B", stopName: "Terminal B", cityName: "Kota B", at: 60 },
	{ seq: 2, stopCode: "C", stopName: "Terminal C", cityName: "Kota C", at: 120 },
	{ seq: 3, stopCode: "D", stopName: "Terminal D", cityName: "Kota D", at: 180 },
];

const ticket = (id: string, seat: string, fromSeq: number, toSeq: number): TManifestTicket => ({
	id,
	bookingCode: `BK${id}`,
	seat,
	passengerName: `Penumpang ${id}`,
	contactPhone: "+6281200001234",
	fromSeq,
	toSeq,
	boardedAt: null,
});

describe("buildManifest", () => {
	const tickets = [
		ticket("1", "1A", 0, 1),
		ticket("2", "1A", 1, 3),
		ticket("3", "2B", 0, 3),
		ticket("4", "1C", 2, 3),
	];
	const manifest = buildManifest(stops, tickets);

	it("lists who boards and who alights at each stop", () => {
		expect(A.map(manifest, (stop) => A.map(stop.boarding, (entry) => entry.ticketId))).toEqual([
			["1", "3"],
			["2"],
			["4"],
			[],
		]);
		expect(A.map(manifest, (stop) => A.map(stop.alighting, (entry) => entry.ticketId))).toEqual([
			[],
			["1"],
			[],
			["2", "4", "3"],
		]);
	});

	it("tracks how many passengers are on board after each stop", () => {
		expect(A.map(manifest, (stop) => stop.onboardAfter)).toEqual([2, 2, 3, 0]);
	});

	it("masks the contact phone and resolves stop names", () => {
		const entry = A.head(A.get(manifest, 1)?.boarding ?? []);
		expect(entry?.phoneMasked).toBe("+6281****234");
		expect(entry?.fromName).toBe("Terminal B");
		expect(entry?.toName).toBe("Terminal D");
	});
});
