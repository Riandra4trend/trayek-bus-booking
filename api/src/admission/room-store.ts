import { A } from "@mobily/ts-belt";
import type { TRoomCounts, TRoomTicket } from "./room-types";
import { fullBucket, type TBucket, type TBucketRate } from "./token-bucket";

const ROOM_SCHEMA: readonly string[] = [
	"CREATE TABLE IF NOT EXISTS bucket (id INTEGER PRIMARY KEY CHECK (id = 1), tokens REAL NOT NULL, refilled_at INTEGER NOT NULL)",
	"CREATE TABLE IF NOT EXISTS tickets (seq INTEGER PRIMARY KEY AUTOINCREMENT, ticket_id TEXT NOT NULL UNIQUE, joined_at INTEGER NOT NULL, admitted_at INTEGER, synthetic INTEGER NOT NULL DEFAULT 0)",
	"CREATE INDEX IF NOT EXISTS tickets_waiting ON tickets (seq) WHERE admitted_at IS NULL",
];

const BUCKET_ROW_ID = 1;
const SYNTHETIC = { YES: 1, NO: 0 } as const;

type TBucketRow = { tokens: number; refilled_at: number };
type TTicketRow = { seq: number; ticket_id: string; joined_at: number; admitted_at: number | null };
type TCountRow = { waiting: number; admitted: number };

export type TRoomStore = {
	readBucket: (rate: TBucketRate, now: number) => TBucket;
	writeBucket: (bucket: TBucket) => void;
	admitHead: (count: number, now: number) => number;
	insertTicket: (ticketId: string, now: number, admittedAt: number | null, synthetic: boolean) => void;
	readTicket: (ticketId: string) => TRoomTicket | null;
	positionOf: (seq: number) => number;
	counts: () => TRoomCounts;
};

export const createRoomStore = (sql: SqlStorage): TRoomStore => {
	A.forEach(ROOM_SCHEMA, (statement) => sql.exec(statement));
	const counts = (): TRoomCounts =>
		A.head(
			sql
				.exec<TCountRow>(
					"SELECT COALESCE(SUM(CASE WHEN admitted_at IS NULL THEN 1 ELSE 0 END), 0) AS waiting, COALESCE(SUM(CASE WHEN admitted_at IS NULL THEN 0 ELSE 1 END), 0) AS admitted FROM tickets",
				)
				.toArray(),
		) ?? { waiting: 0, admitted: 0 };
	return {
		readBucket: (rate, now) => {
			const row = A.head(
				sql.exec<TBucketRow>("SELECT tokens, refilled_at FROM bucket WHERE id = ?", BUCKET_ROW_ID).toArray(),
			);
			return row === undefined || row === null
				? fullBucket(rate, now)
				: { tokens: row.tokens, refilledAt: row.refilled_at };
		},
		writeBucket: (bucket) => {
			sql.exec(
				"INSERT INTO bucket (id, tokens, refilled_at) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET tokens = excluded.tokens, refilled_at = excluded.refilled_at",
				BUCKET_ROW_ID,
				bucket.tokens,
				bucket.refilledAt,
			);
		},
		admitHead: (count, now) => {
			const admitted = Math.min(Math.max(0, count), counts().waiting);
			if (admitted > 0) {
				sql.exec(
					"UPDATE tickets SET admitted_at = ? WHERE seq IN (SELECT seq FROM tickets WHERE admitted_at IS NULL ORDER BY seq LIMIT ?)",
					now,
					admitted,
				);
			}
			return admitted;
		},
		insertTicket: (ticketId, now, admittedAt, synthetic) => {
			sql.exec(
				"INSERT INTO tickets (ticket_id, joined_at, admitted_at, synthetic) VALUES (?, ?, ?, ?)",
				ticketId,
				now,
				admittedAt,
				synthetic ? SYNTHETIC.YES : SYNTHETIC.NO,
			);
		},
		readTicket: (ticketId) => {
			const row = A.head(
				sql
					.exec<TTicketRow>(
						"SELECT seq, ticket_id, joined_at, admitted_at FROM tickets WHERE ticket_id = ?",
						ticketId,
					)
					.toArray(),
			);
			return row === undefined || row === null
				? null
				: { ticketId: row.ticket_id, seq: row.seq, joinedAt: row.joined_at, admittedAt: row.admitted_at };
		},
		positionOf: (seq) =>
			A.head(
				sql
					.exec<{ position: number }>(
						"SELECT COUNT(*) AS position FROM tickets WHERE admitted_at IS NULL AND seq <= ?",
						seq,
					)
					.toArray(),
			)?.position ?? 0,
		counts,
	};
};
