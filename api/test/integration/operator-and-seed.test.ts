import { env } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import {
	API_PATH,
	BOOKING_STATUS,
	PAYMENT_METHOD,
	type TOperatorTripsResponse,
	type TRevenueSummary,
	type TSeedSummary,
	type TWaitingRoomsResponse,
} from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { addDays, wibDateOf } from "../../src/platform/time";
import { SEED_ROUTES, SEED_WAITING_ROOMS } from "../../src/seed/seed-catalogue";
import { api, HTTP_METHOD, readJson, sendJson } from "../helpers/api";

const SEED_INPUT = { seed: 42, pastDays: 1, futureDays: 4 } as const;

describe("demo seed and operator views", () => {
	it("seeds a synthetic network once and reports it in the operator views", async () => {
		const first = await readJson<TSeedSummary>(
			await sendJson(HTTP_METHOD.POST, API_PATH.DEV_SEED, SEED_INPUT),
		);
		expect(first.seeded).toBe(true);
		expect(first.trips).toBe(50);
		expect(first.tickets).toBeGreaterThan(first.trips);

		const again = await readJson<TSeedSummary>(await sendJson(HTTP_METHOD.POST, API_PATH.DEV_SEED, {}));
		expect(again).toMatchObject({ seeded: false, trips: first.trips });

		const today = wibDateOf(Date.now());
		const trips = await readJson<TOperatorTripsResponse>(
			await api(`${API_PATH.OPERATOR_TRIPS}?date=${today}`),
		);
		expect(trips.trips).toHaveLength(10);
		A.forEach(trips.trips, (trip) => {
			const route = A.find(SEED_ROUTES, (candidate) => candidate.code === trip.routeCode);
			expect(A.isNotEmpty(trip.legs)).toBe(true);
			A.forEach(trip.legs, (leg) => {
				expect(leg.sold + leg.held + leg.blocked).toBeLessThanOrEqual(leg.capacity);
				expect(leg.blocked).toBe(A.length(route?.blockedSeats ?? []));
			});
		});

		const revenue = await readJson<TRevenueSummary>(await api(`${API_PATH.OPERATOR_REVENUE}?days=7`));
		expect(revenue.days).toHaveLength(7);
		expect(revenue.revenue).toBeGreaterThan(0);
		expect(
			A.sort(
				A.map(revenue.byMethod, (item) => item.key),
				(left, right) => left.localeCompare(right),
			),
		).toEqual([PAYMENT_METHOD.QRIS, PAYMENT_METHOD.VIRTUAL_ACCOUNT]);
		expect(revenue.resoldSeatLegs).toBeGreaterThan(0);
		expect(revenue.loadFactorPercent).toBeGreaterThan(0);

		const held = await env.DB.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = ?")
			.bind(BOOKING_STATUS.HELD)
			.first<{ n: number }>();
		expect(held?.n ?? 0).toBeGreaterThan(0);
	}, 30_000);

	it("switches on the seeded peak-day waiting room for its route and date only", async () => {
		await sendJson(HTTP_METHOD.POST, API_PATH.DEV_SEED, SEED_INPUT);
		const seeded = A.getUnsafe(SEED_WAITING_ROOMS, 0);
		const peakDay = addDays(wibDateOf(Date.now()), seeded.daysAhead);
		const rooms = await readJson<TWaitingRoomsResponse>(
			await api(`${API_PATH.OPERATOR_WAITING_ROOMS}?date=${peakDay}`),
		);
		expect(A.length(rooms.rooms)).toBe(A.length(SEED_ROUTES));
		const active = A.filter(rooms.rooms, (room) => room.enabled);
		expect(A.map(active, (room) => room.routeId)).toEqual([seeded.routeId]);
		expect(A.getUnsafe(active, 0)).toMatchObject({
			ratePerMinute: seeded.ratePerMinute,
			burst: seeded.burst,
		});
	}, 30_000);
});
