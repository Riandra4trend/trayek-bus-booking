import { A } from "@mobily/ts-belt";
import { SALES_CHANNEL, SEAT_STATE } from "@trayek/contracts";
import { createHold } from "../bookings/hold-service";
import { SALES_CUTOFF_MS } from "../catalogue/trip-view";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import type { TRequestDeps } from "../platform/http/types";
import type { TRandom } from "./prng";
import type { TSeedRoute } from "./seed-catalogue";
import type { TSeedTrip } from "./seed-writer";

export type TScheduledTrip = {
	route: TSeedRoute;
	trip: TSeedTrip;
	daysAhead: number;
};

const LIVE_HOLD_DAYS: readonly number[] = [0, 1];

const holdOnTrip = async (deps: TRequestDeps, item: TScheduledTrip, random: TRandom): Promise<void> => {
	const legCount = A.length(item.route.stops) - 1;
	const fromSeq = random.int(0, legCount - 1);
	const toSeq = random.int(fromSeq + 1, legCount);
	const summary = await inventoryStub(deps.env, item.trip.id).summary(
		inventoryConfig({ id: item.trip.id, layoutCode: item.route.layoutCode, legCount }),
		fromSeq,
		toSeq,
		deps.now,
		null,
	);
	const free = A.filter(summary?.seats ?? [], (seat) => seat.state === SEAT_STATE.AVAILABLE);
	const count = Math.min(A.length(free), random.int(1, 2));
	if (count === 0) {
		return;
	}
	const start = random.int(0, A.length(free) - count);
	await createHold(deps, item.trip.id, {
		fromSeq,
		toSeq,
		seats: [...A.map(A.slice(free, start, count), (seat) => seat.label)],
		channel: SALES_CHANNEL.WEB,
	});
};

export const seedLiveHolds = async (
	deps: TRequestDeps,
	scheduled: readonly TScheduledTrip[],
	random: TRandom,
): Promise<void> => {
	const candidates = A.filter(
		scheduled,
		(item) => A.includes(LIVE_HOLD_DAYS, item.daysAhead) && item.trip.departsAt - deps.now > SALES_CUTOFF_MS,
	);
	await A.reduce(candidates, Promise.resolve(), async (previous, item) => {
		await previous;
		await holdOnTrip(deps, item, random);
	});
};
