import type { THoldStatus } from "./types";

export const INVENTORY_SCHEMA: readonly string[] = [
	"CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
	"CREATE TABLE IF NOT EXISTS seats (label TEXT PRIMARY KEY, position INTEGER NOT NULL, blocked INTEGER NOT NULL DEFAULT 0)",
	"CREATE TABLE IF NOT EXISTS holds (hold_id TEXT PRIMARY KEY, from_seq INTEGER NOT NULL, to_seq INTEGER NOT NULL, leg_mask INTEGER NOT NULL, status TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)",
	"CREATE INDEX IF NOT EXISTS holds_by_status ON holds (status, expires_at)",
	"CREATE TABLE IF NOT EXISTS hold_seats (hold_id TEXT NOT NULL, label TEXT NOT NULL, PRIMARY KEY (hold_id, label))",
	"CREATE TABLE IF NOT EXISTS sales (sale_id TEXT NOT NULL, label TEXT NOT NULL, leg_mask INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (sale_id, label))",
];

export const META_KEY = {
	TRIP_ID: "trip_id",
	LEG_COUNT: "leg_count",
	LAYOUT_CODE: "layout_code",
} as const;

export const SQL_FLAG = {
	TRUE: 1,
	FALSE: 0,
} as const;

export type TSeatRow = { label: string; position: number; blocked: number };

export type TRefRow = { label: string; ref: string; leg_mask: number };

export type THoldRow = {
	hold_id: string;
	from_seq: number;
	to_seq: number;
	leg_mask: number;
	status: THoldStatus;
	expires_at: number;
	created_at: number;
};
