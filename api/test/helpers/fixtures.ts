import { env } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import { LAYOUT_CODE, type TLayoutCode, TRIP_STATUS, VEHICLE_CLASS } from "@trayek/contracts";
import { HOUR_MS, MINUTE_MS, wibDateOf } from "../../src/platform/time";

export const FIXTURE_STOPS = [
	{ code: "TST-A", city: "TSA", name: "Terminal Uji A", offset: 0, fare: 30000 },
	{ code: "TST-B", city: "TSB", name: "Terminal Uji B", offset: 60, fare: 40000 },
	{ code: "TST-C", city: "TSC", name: "Terminal Uji C", offset: 120, fare: 50000 },
	{ code: "TST-D", city: "TSD", name: "Terminal Uji D", offset: 180, fare: null },
] as const;

export const FIXTURE_ROUTE_ID = "rte-test";

export const fixtureRouteId = (layoutCode: TLayoutCode): string => `${FIXTURE_ROUTE_ID}-${layoutCode}`;

const catalogue = async (layoutCode: TLayoutCode): Promise<void> => {
	const db = env.DB;
	await db.batch([
		...A.map(FIXTURE_STOPS, (stop) =>
			db
				.prepare("INSERT OR IGNORE INTO cities (code, name, province) VALUES (?, ?, ?)")
				.bind(stop.city, `Kota ${stop.city}`, "Provinsi Uji"),
		),
		...A.map(FIXTURE_STOPS, (stop) =>
			db
				.prepare("INSERT OR IGNORE INTO stops (code, city_code, name) VALUES (?, ?, ?)")
				.bind(stop.code, stop.city, stop.name),
		),
		db
			.prepare(
				"INSERT OR IGNORE INTO routes (id, code, name, vehicle_class, layout_code) VALUES (?, ?, ?, ?, ?)",
			)
			.bind(
				fixtureRouteId(layoutCode),
				`TST-${layoutCode}`,
				"Rute Uji A - D",
				VEHICLE_CLASS.EXECUTIVE,
				layoutCode,
			),
		...A.mapWithIndex(FIXTURE_STOPS, (seq, stop) =>
			db
				.prepare(
					"INSERT OR IGNORE INTO route_stops (route_id, seq, stop_code, offset_minutes, fare_to_next) VALUES (?, ?, ?, ?, ?)",
				)
				.bind(fixtureRouteId(layoutCode), seq, stop.code, stop.offset, stop.fare),
		),
	]);
};

export type TTripFixture = {
	tripId: string;
	departsAt: number;
	routeId: string;
	serviceDate: string;
};

export type TTripFixtureOptions = {
	departsInMs?: number;
	layoutCode?: TLayoutCode;
};

export const createTrip = async (options: TTripFixtureOptions = {}): Promise<TTripFixture> => {
	const layoutCode = options.layoutCode ?? LAYOUT_CODE.SHUTTLE_12;
	await catalogue(layoutCode);
	const tripId = `trip-${crypto.randomUUID().slice(0, 8)}`;
	const departsAt = Date.now() + (options.departsInMs ?? 48 * HOUR_MS);
	const serviceDate = wibDateOf(departsAt);
	await env.DB.prepare(
		"INSERT INTO trips (id, route_id, departs_at, service_date, vehicle_code, status) VALUES (?, ?, ?, ?, ?, ?)",
	)
		.bind(tripId, fixtureRouteId(layoutCode), departsAt, serviceDate, "TRY-T01", TRIP_STATUS.SCHEDULED)
		.run();
	return { tripId, departsAt, routeId: fixtureRouteId(layoutCode), serviceDate };
};

export const minutesFromNow = (minutes: number): number => Date.now() + minutes * MINUTE_MS;
