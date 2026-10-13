import { A } from "@mobily/ts-belt";
import { seatLabels } from "@trayek/contracts";
import {
	INVENTORY_SCHEMA,
	META_KEY,
	SQL_FLAG,
	type THoldRow,
	type TRefRow,
	type TSeatRow,
} from "./inventory-schema";
import {
	HOLD_STATUS,
	type THoldExpiry,
	type THoldRecord,
	type THoldStatus,
	type TInventoryConfig,
	type TMaskRef,
	type TSeatOccupancy,
} from "./types";

export type TInventoryStore = {
	configure: (config: TInventoryConfig) => void;
	legCount: () => number;
	readOccupancy: (now: number) => readonly TSeatOccupancy[];
	readHold: (holdId: string) => THoldRecord | null;
	insertHold: (hold: THoldRecord) => void;
	setHoldStatus: (holdId: string, status: THoldStatus) => void;
	replaceHoldSeats: (holdId: string, seats: readonly string[]) => void;
	insertSales: (saleId: string, seats: readonly string[], legMask: number, now: number) => void;
	setSeatBlocked: (label: string, blocked: boolean) => void;
	expireDueHolds: (now: number) => readonly string[];
	nextExpiry: () => number | null;
	activeHoldExpiry: (now: number) => readonly THoldExpiry[];
};

const refsFor = (rows: readonly TRefRow[], label: string): readonly TMaskRef[] =>
	A.map(
		A.filter(rows, (row) => row.label === label),
		(row) => ({ ref: row.ref, legMask: row.leg_mask }),
	);

export const createInventoryStore = (sql: SqlStorage): TInventoryStore => {
	A.forEach(INVENTORY_SCHEMA, (statement) => sql.exec(statement));
	const readMeta = (key: string): string | null =>
		A.head(sql.exec<{ value: string }>("SELECT value FROM meta WHERE key = ?", key).toArray())?.value ?? null;
	const writeMeta = (key: string, value: string): void => {
		sql.exec("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", key, value);
	};
	const seatsOf = (holdId: string): readonly string[] =>
		A.map(
			sql
				.exec<{ label: string }>("SELECT label FROM hold_seats WHERE hold_id = ? ORDER BY label", holdId)
				.toArray(),
			(row) => row.label,
		);
	return {
		configure: (config) => {
			if (readMeta(META_KEY.TRIP_ID) !== null) {
				return;
			}
			writeMeta(META_KEY.TRIP_ID, config.tripId);
			writeMeta(META_KEY.LEG_COUNT, String(config.legCount));
			writeMeta(META_KEY.LAYOUT_CODE, config.layoutCode);
			A.forEachWithIndex(seatLabels(config.layoutCode), (position, label) => {
				sql.exec(
					"INSERT INTO seats (label, position, blocked) VALUES (?, ?, ?)",
					label,
					position,
					SQL_FLAG.FALSE,
				);
			});
		},
		legCount: () => Number.parseInt(readMeta(META_KEY.LEG_COUNT) ?? "0", 10),
		readOccupancy: (now) => {
			const seats = sql
				.exec<TSeatRow>("SELECT label, position, blocked FROM seats ORDER BY position")
				.toArray();
			const sales = sql.exec<TRefRow>("SELECT label, sale_id AS ref, leg_mask FROM sales").toArray();
			const holds = sql
				.exec<TRefRow>(
					"SELECT hs.label AS label, h.hold_id AS ref, h.leg_mask AS leg_mask FROM holds h JOIN hold_seats hs ON hs.hold_id = h.hold_id WHERE h.status = ? AND h.expires_at > ?",
					HOLD_STATUS.ACTIVE,
					now,
				)
				.toArray();
			return A.map(seats, (seat) => ({
				label: seat.label,
				position: seat.position,
				blocked: seat.blocked === SQL_FLAG.TRUE,
				sales: refsFor(sales, seat.label),
				holds: refsFor(holds, seat.label),
			}));
		},
		readHold: (holdId) => {
			const row = A.head(sql.exec<THoldRow>("SELECT * FROM holds WHERE hold_id = ?", holdId).toArray());
			return row === undefined || row === null
				? null
				: {
						holdId: row.hold_id,
						fromSeq: row.from_seq,
						toSeq: row.to_seq,
						legMask: row.leg_mask,
						status: row.status,
						expiresAt: row.expires_at,
						createdAt: row.created_at,
						seats: seatsOf(row.hold_id),
					};
		},
		insertHold: (hold) => {
			sql.exec(
				"INSERT INTO holds (hold_id, from_seq, to_seq, leg_mask, status, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
				hold.holdId,
				hold.fromSeq,
				hold.toSeq,
				hold.legMask,
				hold.status,
				hold.expiresAt,
				hold.createdAt,
			);
			A.forEach(hold.seats, (label) => {
				sql.exec("INSERT INTO hold_seats (hold_id, label) VALUES (?, ?)", hold.holdId, label);
			});
		},
		setHoldStatus: (holdId, status) => {
			sql.exec("UPDATE holds SET status = ? WHERE hold_id = ?", status, holdId);
		},
		replaceHoldSeats: (holdId, seats) => {
			sql.exec("DELETE FROM hold_seats WHERE hold_id = ?", holdId);
			A.forEach(seats, (label) => {
				sql.exec("INSERT INTO hold_seats (hold_id, label) VALUES (?, ?)", holdId, label);
			});
		},
		insertSales: (saleId, seats, legMask, now) => {
			A.forEach(seats, (label) => {
				sql.exec(
					"INSERT OR IGNORE INTO sales (sale_id, label, leg_mask, created_at) VALUES (?, ?, ?, ?)",
					saleId,
					label,
					legMask,
					now,
				);
			});
		},
		setSeatBlocked: (label, blocked) => {
			sql.exec(
				"UPDATE seats SET blocked = ? WHERE label = ?",
				blocked ? SQL_FLAG.TRUE : SQL_FLAG.FALSE,
				label,
			);
		},
		expireDueHolds: (now) => {
			const due = A.map(
				sql
					.exec<{ hold_id: string }>(
						"SELECT hold_id FROM holds WHERE status = ? AND expires_at <= ?",
						HOLD_STATUS.ACTIVE,
						now,
					)
					.toArray(),
				(row) => row.hold_id,
			);
			sql.exec(
				"UPDATE holds SET status = ? WHERE status = ? AND expires_at <= ?",
				HOLD_STATUS.EXPIRED,
				HOLD_STATUS.ACTIVE,
				now,
			);
			return due;
		},
		nextExpiry: () =>
			A.head(
				sql
					.exec<{ next: number | null }>(
						"SELECT MIN(expires_at) AS next FROM holds WHERE status = ?",
						HOLD_STATUS.ACTIVE,
					)
					.toArray(),
			)?.next ?? null,
		activeHoldExpiry: (now) =>
			A.map(
				sql
					.exec<{ hold_id: string; expires_at: number }>(
						"SELECT hold_id, expires_at FROM holds WHERE status = ? AND expires_at > ?",
						HOLD_STATUS.ACTIVE,
						now,
					)
					.toArray(),
				(row) => ({ ref: row.hold_id, expiresAt: row.expires_at }),
			),
	};
};
