import { A } from "@mobily/ts-belt";
import {
	type TCity,
	type TLayoutCode,
	TRIP_STATUS,
	type TTripStatus,
	type TVehicleClass,
} from "@trayek/contracts";
import type { TRoomSettings } from "../admission/room-types";
import { SQL_FLAG } from "../inventory/inventory-schema";

export type TRouteStopRecord = {
	seq: number;
	stopCode: string;
	stopName: string;
	cityCode: string;
	cityName: string;
	offsetMinutes: number;
	fareToNext: number | null;
};

export type TTripRecord = {
	id: string;
	routeId: string;
	routeCode: string;
	routeName: string;
	vehicleClass: TVehicleClass;
	layoutCode: TLayoutCode;
	vehicleCode: string;
	status: TTripStatus;
	departsAt: number;
	serviceDate: string;
	stops: readonly TRouteStopRecord[];
	legCount: number;
	waitingRoom: TRoomSettings | null;
};

type TTripRow = {
	id: string;
	route_id: string;
	route_code: string;
	route_name: string;
	vehicle_class: TVehicleClass;
	layout_code: TLayoutCode;
	vehicle_code: string;
	status: TTripStatus;
	departs_at: number;
	service_date: string;
	queue_enabled: number | null;
	queue_rate: number | null;
	queue_burst: number | null;
};

type TRouteStopRow = {
	seq: number;
	stop_code: string;
	stop_name: string;
	city_code: string;
	city_name: string;
	offset_minutes: number;
	fare_to_next: number | null;
};

type TCityStopRow = {
	city_code: string;
	city_name: string;
	province: string;
	stop_code: string;
	stop_name: string;
};

export type TSearchRow = {
	trip_id: string;
	from_seq: number;
	to_seq: number;
};

const TRIP_SELECT =
	"SELECT t.id, t.route_id, r.code AS route_code, r.name AS route_name, r.vehicle_class, r.layout_code, t.vehicle_code, t.status, t.departs_at, t.service_date, w.enabled AS queue_enabled, w.rate_per_minute AS queue_rate, w.burst AS queue_burst FROM trips t JOIN routes r ON r.id = t.route_id LEFT JOIN waiting_rooms w ON w.route_id = t.route_id AND w.service_date = t.service_date";

const roomSettingsOf = (row: TTripRow): TRoomSettings | null =>
	row.queue_enabled === null || row.queue_rate === null || row.queue_burst === null
		? null
		: { enabled: row.queue_enabled === SQL_FLAG.TRUE, ratePerMinute: row.queue_rate, burst: row.queue_burst };

const toStop = (row: TRouteStopRow): TRouteStopRecord => ({
	seq: row.seq,
	stopCode: row.stop_code,
	stopName: row.stop_name,
	cityCode: row.city_code,
	cityName: row.city_name,
	offsetMinutes: row.offset_minutes,
	fareToNext: row.fare_to_next,
});

export const findRouteStops = async (
	db: D1Database,
	routeId: string,
): Promise<readonly TRouteStopRecord[]> => {
	const { results } = await db
		.prepare(
			"SELECT rs.seq, rs.stop_code, s.name AS stop_name, c.code AS city_code, c.name AS city_name, rs.offset_minutes, rs.fare_to_next FROM route_stops rs JOIN stops s ON s.code = rs.stop_code JOIN cities c ON c.code = s.city_code WHERE rs.route_id = ? ORDER BY rs.seq",
		)
		.bind(routeId)
		.all<TRouteStopRow>();
	return A.map(results, toStop);
};

const toTrip = (row: TTripRow, stops: readonly TRouteStopRecord[]): TTripRecord => ({
	id: row.id,
	routeId: row.route_id,
	routeCode: row.route_code,
	routeName: row.route_name,
	vehicleClass: row.vehicle_class,
	layoutCode: row.layout_code,
	vehicleCode: row.vehicle_code,
	status: row.status,
	departsAt: row.departs_at,
	serviceDate: row.service_date,
	stops,
	legCount: A.length(stops) - 1,
	waitingRoom: roomSettingsOf(row),
});

export const findTrip = async (db: D1Database, tripId: string): Promise<TTripRecord | null> => {
	const row = await db.prepare(`${TRIP_SELECT} WHERE t.id = ?`).bind(tripId).first<TTripRow>();
	return row === null ? null : toTrip(row, await findRouteStops(db, row.route_id));
};

export const listTripsDeparting = async (
	db: D1Database,
	start: number,
	end: number,
): Promise<readonly TTripRecord[]> => {
	const { results } = await db
		.prepare(`${TRIP_SELECT} WHERE t.departs_at >= ? AND t.departs_at < ? ORDER BY t.departs_at`)
		.bind(start, end)
		.all<TTripRow>();
	const routeIds = A.uniq(A.map(results, (row) => row.route_id));
	const stopsByRoute = await Promise.all(
		A.map(routeIds, async (routeId) => [routeId, await findRouteStops(db, routeId)] as const),
	);
	return A.map(results, (row) =>
		toTrip(row, A.find(stopsByRoute, ([routeId]) => routeId === row.route_id)?.[1] ?? []),
	);
};

export const searchTripRows = async (
	db: D1Database,
	fromCity: string,
	toCity: string,
	start: number,
	end: number,
): Promise<readonly TSearchRow[]> => {
	const { results } = await db
		.prepare(
			"SELECT t.id AS trip_id, fs.seq AS from_seq, ts.seq AS to_seq FROM trips t JOIN route_stops fs ON fs.route_id = t.route_id JOIN stops f ON f.code = fs.stop_code JOIN route_stops ts ON ts.route_id = t.route_id JOIN stops d ON d.code = ts.stop_code WHERE f.city_code = ?1 AND d.city_code = ?2 AND fs.seq < ts.seq AND t.status = ?5 AND t.departs_at + fs.offset_minutes * 60000 >= ?3 AND t.departs_at + fs.offset_minutes * 60000 < ?4 ORDER BY t.departs_at + fs.offset_minutes * 60000",
		)
		.bind(fromCity, toCity, start, end, TRIP_STATUS.SCHEDULED)
		.all<TSearchRow>();
	return results;
};

export const listCities = async (db: D1Database): Promise<readonly TCity[]> => {
	const { results } = await db
		.prepare(
			"SELECT c.code AS city_code, c.name AS city_name, c.province, s.code AS stop_code, s.name AS stop_name FROM cities c JOIN stops s ON s.city_code = c.code ORDER BY c.name, s.name",
		)
		.all<TCityStopRow>();
	const cityCodes = A.uniq(A.map(results, (row) => row.city_code));
	return A.filterMap(cityCodes, (code) => {
		const rows = A.filter(results, (row) => row.city_code === code);
		const first = A.head(rows);
		return first === undefined || first === null
			? undefined
			: {
					code,
					name: first.city_name,
					province: first.province,
					stops: A.map(rows, (row) => ({
						code: row.stop_code,
						name: row.stop_name,
						cityCode: code,
						cityName: row.city_name,
					})),
				};
	});
};
