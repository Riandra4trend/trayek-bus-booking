import { runDurableObjectAlarm } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import { BOOKING_STATUS, CONFIRM_OUTCOME, SEAT_STATE } from "@trayek/contracts";
import { describe, expect, it, vi } from "vitest";
import { createTrip } from "../helpers/fixtures";
import {
	HOLD_TTL_MS,
	holdRequest,
	inventoryFor,
	SHUTTLE_SEATS,
	stateIn,
	tripInventory,
} from "../helpers/inventory";

const lapsed = (): number => Date.now() - 2 * HOLD_TTL_MS;

describe("TripInventory expiry and late confirmation", () => {
	it("frees an expired hold on read even before the alarm runs", async () => {
		const { config, stub } = tripInventory();
		await stub.hold(config, holdRequest("old", 0, 3, ["1A"], lapsed()));
		const summary = await stub.summary(config, 0, 3, Date.now(), null);
		expect(stateIn(summary, "1A")).toBe(SEAT_STATE.AVAILABLE);
	});

	it("marks lapsed holds expired in the alarm and updates the booking row", async () => {
		const trip = await createTrip();
		const { config, stub } = inventoryFor(trip.tripId);
		await env.DB.prepare(
			"INSERT INTO bookings (id, code, trip_id, hold_id, from_seq, to_seq, seats, status, amount, fare_rule, channel, access_hash, created_at, expires_at, updated_at) VALUES ('bkg-alarm', 'ALARM234', ?, 'alarm-hold', 0, 3, '[\"1A\"]', 'HELD', 1000, 'STANDARD', 'WEB', 'x', 0, 0, 0)",
		)
			.bind(config.tripId)
			.run();
		await stub.hold(config, holdRequest("alarm-hold", 0, 3, ["1A"], lapsed()));
		await runDurableObjectAlarm(stub);
		await vi.waitFor(async () => {
			const row = await env.DB.prepare("SELECT status FROM bookings WHERE id = 'bkg-alarm'").first<{
				status: string;
			}>();
			expect(row?.status).toBe(BOOKING_STATUS.EXPIRED);
		});
		const snapshot = await stub.snapshot(config, Date.now());
		expect(snapshot.holdExpiry).toEqual([]);
	});

	it("re-acquires the same seats when a payment lands after expiry", async () => {
		const { config, stub } = tripInventory();
		await stub.hold(config, holdRequest("late", 1, 3, ["2A"], lapsed()));
		expect(await stub.confirm(config, "late", Date.now())).toEqual({
			outcome: CONFIRM_OUTCOME.REACQUIRED,
			seats: ["2A"],
		});
	});

	it("moves a late payer to another free seat on the same legs", async () => {
		const { config, stub } = tripInventory();
		await stub.hold(config, holdRequest("late", 0, 2, ["2A"], lapsed()));
		expect((await stub.hold(config, holdRequest("newcomer", 1, 2, ["2A"]))).ok).toBe(true);
		const result = await stub.confirm(config, "late", Date.now());
		expect(result?.outcome).toBe(CONFIRM_OUTCOME.REASSIGNED);
		expect(result?.seats).not.toContain("2A");
	});

	it("reports unavailable when no seat is left for a late payment", async () => {
		const { config, stub } = tripInventory();
		await stub.hold(config, holdRequest("late", 0, 3, ["1A"], lapsed()));
		expect((await stub.hold(config, holdRequest("everyone", 0, 3, SHUTTLE_SEATS))).ok).toBe(true);
		expect(await stub.confirm(config, "everyone", Date.now())).toMatchObject({
			outcome: CONFIRM_OUTCOME.CONFIRMED,
		});
		expect(await stub.confirm(config, "late", Date.now())).toMatchObject({
			outcome: CONFIRM_OUTCOME.UNAVAILABLE,
		});
	});

	it("treats a second confirmation as idempotent", async () => {
		const { config, stub } = tripInventory();
		await stub.hold(config, holdRequest("twice", 0, 1, ["3C"]));
		const first = await stub.confirm(config, "twice", Date.now());
		const second = await stub.confirm(config, "twice", Date.now());
		expect(second).toEqual(first);
		const snapshot = await stub.snapshot(config, Date.now());
		expect(A.find(snapshot.seats, (seat) => seat.label === "3C")?.sales).toHaveLength(1);
	});
});
