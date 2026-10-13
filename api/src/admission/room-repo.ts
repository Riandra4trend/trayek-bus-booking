import type { TWaitingRoomInput } from "@trayek/contracts";
import { SQL_FLAG } from "../inventory/inventory-schema";

export type TRoomRow = {
	route_id: string;
	route_code: string;
	route_name: string;
	enabled: number | null;
	rate_per_minute: number | null;
	burst: number | null;
};

const ROOM_SELECT =
	"SELECT r.id AS route_id, r.code AS route_code, r.name AS route_name, w.enabled, w.rate_per_minute, w.burst FROM routes r LEFT JOIN waiting_rooms w ON w.route_id = r.id AND w.service_date = ?1";

export const listRoomRows = async (db: D1Database, serviceDate: string): Promise<readonly TRoomRow[]> => {
	const { results } = await db.prepare(`${ROOM_SELECT} ORDER BY r.code`).bind(serviceDate).all<TRoomRow>();
	return results;
};

export const findRoomRow = (db: D1Database, routeId: string, serviceDate: string): Promise<TRoomRow | null> =>
	db.prepare(`${ROOM_SELECT} WHERE r.id = ?2`).bind(serviceDate, routeId).first<TRoomRow>();

export const upsertRoomStatement = (
	db: D1Database,
	routeId: string,
	serviceDate: string,
	input: TWaitingRoomInput,
	now: number,
): D1PreparedStatement =>
	db
		.prepare(
			"INSERT INTO waiting_rooms (route_id, service_date, enabled, rate_per_minute, burst, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (route_id, service_date) DO UPDATE SET enabled = excluded.enabled, rate_per_minute = excluded.rate_per_minute, burst = excluded.burst, updated_at = excluded.updated_at",
		)
		.bind(
			routeId,
			serviceDate,
			input.enabled ? SQL_FLAG.TRUE : SQL_FLAG.FALSE,
			input.ratePerMinute,
			input.burst,
			now,
		);

export const upsertRoom = async (
	db: D1Database,
	routeId: string,
	serviceDate: string,
	input: TWaitingRoomInput,
	now: number,
): Promise<void> => {
	await upsertRoomStatement(db, routeId, serviceDate, input, now).run();
};
