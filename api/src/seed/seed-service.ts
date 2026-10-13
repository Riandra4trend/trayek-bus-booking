import { A } from "@mobily/ts-belt";
import { ERROR_CODE, type TSeedInput, type TSeedSummary } from "@trayek/contracts";
import { match } from "ts-pattern";
import { upsertRoomStatement } from "../admission/room-repo";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import { ensure } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { addDays, MINUTE_MS, wibDateOf } from "../platform/time";
import { LOG_EVENT } from "../shared/log-events";
import { createRandom, type TRandom } from "./prng";
import { SEED_ROUTES, SEED_WAITING_ROOMS, type TSeedRoute } from "./seed-catalogue";
import { seedLiveHolds, type TScheduledTrip } from "./seed-holds";
import { planTripBookings, type TPlannedBooking } from "./seed-plan";
import {
	bookingStatements,
	catalogueStatements,
	runInBatches,
	type TSeedTrip,
	tripStatement,
} from "./seed-writer";

type TSeedCounts = { trips: number; bookings: number; tickets: number };

const countRows = async (db: D1Database): Promise<TSeedCounts> => {
	const row = await db
		.prepare(
			"SELECT (SELECT COUNT(*) FROM trips) AS trips, (SELECT COUNT(*) FROM bookings) AS bookings, (SELECT COUNT(*) FROM tickets) AS tickets",
		)
		.first<TSeedCounts>();
	return row ?? { trips: 0, bookings: 0, tickets: 0 };
};

export const sequential = async <T, R>(
	items: readonly T[],
	run: (item: T) => Promise<R>,
): Promise<readonly R[]> =>
	A.reduce(items, Promise.resolve([] as readonly R[]), async (previous, item) => [
		...(await previous),
		await run(item),
	]);

const LOAD_BAND = {
	PAST: [0.62, 0.9],
	TODAY: [0.55, 0.82],
	TOMORROW: [0.4, 0.66],
	LATER: [0.12, 0.42],
} as const;

export const targetLoadFor = (daysAhead: number, random: TRandom): number => {
	const [low, high] = match(daysAhead)
		.when(
			(days) => days < 0,
			() => LOAD_BAND.PAST,
		)
		.with(0, () => LOAD_BAND.TODAY)
		.with(1, () => LOAD_BAND.TOMORROW)
		.otherwise(() => LOAD_BAND.LATER);
	return low + random.next() * (high - low);
};

const tripsFor = (route: TSeedRoute, date: string): readonly TSeedTrip[] =>
	A.mapWithIndex(route.departures, (index, time) => ({
		id: `${route.code.toLowerCase()}-${date.replace(/-/g, "")}-${time.replace(":", "")}`,
		routeId: route.id,
		departsAt: Date.parse(`${date}T${time}:00+07:00`),
		serviceDate: date,
		vehicleCode: `${route.vehiclePrefix}${String(index + 1).padStart(2, "0")}`,
	}));

const legFaresOf = (route: TSeedRoute): readonly number[] =>
	A.filterMap(route.stops, (stop) => stop.fareToNext ?? undefined);

const seedTrip = async (
	deps: TRequestDeps,
	item: TScheduledTrip,
	random: TRandom,
): Promise<readonly TPlannedBooking[]> => {
	const legFares = legFaresOf(item.route);
	const planned = planTripBookings({
		tripId: item.trip.id,
		layoutCode: item.route.layoutCode,
		vehicleClass: item.route.vehicleClass,
		legFares,
		stopTimes: A.map(item.route.stops, (stop) => item.trip.departsAt + stop.offsetMinutes * MINUTE_MS),
		blockedSeats: item.route.blockedSeats,
		now: deps.now,
		targetLoad: targetLoadFor(item.daysAhead, random),
		random,
	});
	const config = inventoryConfig({
		id: item.trip.id,
		layoutCode: item.route.layoutCode,
		legCount: A.length(legFares),
	});
	const sales = A.map(planned, (booking) => ({
		saleId: booking.saleId,
		seats: booking.seats,
		fromSeq: booking.fromSeq,
		toSeq: booking.toSeq,
	}));
	const result = await inventoryStub(deps.env, item.trip.id).seed(
		config,
		sales,
		item.route.blockedSeats,
		deps.now,
	);
	return A.filter(planned, (booking) => A.includes(result.applied, booking.saleId));
};

export const scheduleTrips = (today: string, input: TSeedInput): readonly TScheduledTrip[] =>
	A.flat(
		A.map(
			A.makeWithIndex(input.pastDays + input.futureDays, (index) => index - input.pastDays),
			(daysAhead) =>
				A.flat(
					A.map(SEED_ROUTES, (route) =>
						A.map(tripsFor(route, addDays(today, daysAhead)), (trip) => ({ route, trip, daysAhead })),
					),
				),
		),
	);

const waitingRoomStatements = (
	db: D1Database,
	today: string,
	input: TSeedInput,
	now: number,
): readonly D1PreparedStatement[] =>
	A.map(
		A.filter(SEED_WAITING_ROOMS, (room) => room.daysAhead < input.futureDays),
		(room) =>
			upsertRoomStatement(
				db,
				room.routeId,
				addDays(today, room.daysAhead),
				{ enabled: true, ratePerMinute: room.ratePerMinute, burst: room.burst },
				now,
			),
	);

export const seedDemoData = async (deps: TRequestDeps, input: TSeedInput): Promise<TSeedSummary> => {
	ensure(deps.config.demoMode, ERROR_CODE.DEMO_DISABLED);
	const db = deps.env.DB;
	const existing = await countRows(db);
	if (existing.trips > 0) {
		deps.logger.info(LOG_EVENT.SEED_SKIPPED, existing);
		return { seeded: false, ...existing };
	}
	const random = createRandom(input.seed);
	const today = wibDateOf(deps.now);
	const scheduled = scheduleTrips(today, input);
	await runInBatches(db, [
		...catalogueStatements(db),
		...A.map(scheduled, (item) => tripStatement(db, item.trip)),
		...waitingRoomStatements(db, today, input, deps.now),
	]);
	const perTrip = await sequential(scheduled, async (item) => {
		const bookings = await seedTrip(deps, item, random);
		return A.flat(
			await Promise.all(A.map(bookings, (booking) => bookingStatements(db, item.trip.id, booking))),
		);
	});
	await runInBatches(db, A.flat(perTrip));
	await seedLiveHolds(deps, scheduled, random);
	const counts = await countRows(db);
	deps.logger.info(LOG_EVENT.SEED_COMPLETED, counts);
	return { seeded: true, ...counts };
};
