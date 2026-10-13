import type { TConfirmOutcome, TErrorCode, TLayoutCode, TSeatConflict, TSeatState } from "@trayek/contracts";

export type TInventoryConfig = {
	tripId: string;
	legCount: number;
	layoutCode: TLayoutCode;
};

export type TMaskRef = {
	ref: string;
	legMask: number;
};

export type TSeatOccupancy = {
	label: string;
	position: number;
	blocked: boolean;
	sales: readonly TMaskRef[];
	holds: readonly TMaskRef[];
};

export type TLegCount = {
	sold: number;
	held: number;
	blocked: number;
};

export type THoldExpiry = {
	ref: string;
	expiresAt: number;
};

export type TSeatBlockOutcome =
	| { ok: true; seat: string; blocked: boolean }
	| { ok: false; code: TErrorCode; refs: readonly string[] };

export type THoldRequest = {
	holdId: string;
	fromSeq: number;
	toSeq: number;
	seats: readonly string[];
	ttlMs: number;
	now: number;
};

export type THoldResult =
	| {
			ok: true;
			holdId: string;
			seats: readonly string[];
			expiresAt: number;
			legLoadsBefore: readonly TLegCount[];
			seatCount: number;
	  }
	| {
			ok: false;
			code: TErrorCode;
			conflicts: readonly TSeatConflict[];
			unknownSeats: readonly string[];
	  };

export type TConfirmResult = {
	outcome: TConfirmOutcome;
	seats: readonly string[];
};

export type TReleaseResult = {
	released: boolean;
};

export type TSegmentSummary = {
	available: number;
	seatCount: number;
	legLoads: readonly TLegCount[];
	seats: readonly { label: string; state: TSeatState }[];
};

export type TInventorySnapshot = {
	legCount: number;
	seats: readonly TSeatOccupancy[];
	holdExpiry: readonly THoldExpiry[];
};

export type TSeedSale = {
	saleId: string;
	seats: readonly string[];
	fromSeq: number;
	toSeq: number;
};

export type TSeedSalesResult = {
	applied: readonly string[];
	rejected: readonly string[];
};

export const HOLD_STATUS = {
	ACTIVE: "ACTIVE",
	CONFIRMED: "CONFIRMED",
	RELEASED: "RELEASED",
	EXPIRED: "EXPIRED",
} as const;
export type THoldStatus = (typeof HOLD_STATUS)[keyof typeof HOLD_STATUS];

export type THoldRecord = {
	holdId: string;
	fromSeq: number;
	toSeq: number;
	legMask: number;
	status: THoldStatus;
	expiresAt: number;
	createdAt: number;
	seats: readonly string[];
};
