import { env } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import { LAYOUT_CODE } from "@trayek/contracts";
import type { TripInventory } from "../../src/inventory/trip-inventory";
import type { THoldRequest, TInventoryConfig, TSegmentSummary } from "../../src/inventory/types";
import { MINUTE_MS } from "../../src/platform/time";

export const HOLD_TTL_MS = 10 * MINUTE_MS;

export const SHUTTLE_SEATS: readonly string[] = [
	"1A",
	"1B",
	"1C",
	"2A",
	"2B",
	"2C",
	"3A",
	"3B",
	"3C",
	"4A",
	"4B",
	"4C",
];

export type TInventoryFixture = {
	config: TInventoryConfig;
	stub: DurableObjectStub<TripInventory>;
};

export const inventoryFor = (tripId: string, legCount = 3): TInventoryFixture => ({
	config: { tripId, legCount, layoutCode: LAYOUT_CODE.SHUTTLE_12 },
	stub: env.TRIP_INVENTORY.get(env.TRIP_INVENTORY.idFromName(tripId)),
});

export const tripInventory = (legCount = 3): TInventoryFixture =>
	inventoryFor(`do-${crypto.randomUUID()}`, legCount);

export const stateIn = (summary: TSegmentSummary | null, label: string): string | undefined =>
	A.find(summary?.seats ?? [], (seat) => seat.label === label)?.state;

export const holdRequest = (
	holdId: string,
	fromSeq: number,
	toSeq: number,
	seats: readonly string[],
	now = Date.now(),
): THoldRequest => ({
	holdId,
	fromSeq,
	toSeq,
	seats,
	ttlMs: HOLD_TTL_MS,
	now,
});
