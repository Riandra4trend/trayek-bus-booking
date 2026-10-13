import { A } from "@mobily/ts-belt";
import { CONFIRM_OUTCOME, ERROR_CODE } from "@trayek/contracts";
import { match } from "ts-pattern";
import { allocateSeats } from "./allocator";
import { isValidSegment, segmentMask } from "./bitmask";
import type { TInventoryStore } from "./inventory-store";
import { countFree, findConflicts, legLoads, seatStateFor, unknownLabels } from "./occupancy";
import {
	HOLD_STATUS,
	type TConfirmResult,
	type THoldRecord,
	type THoldRequest,
	type THoldResult,
	type TReleaseResult,
	type TSeedSale,
	type TSeedSalesResult,
	type TSegmentSummary,
} from "./types";

type THoldRejection = Extract<THoldResult, { ok: false }>;

const rejected = (
	code: THoldRejection["code"],
	conflicts: THoldRejection["conflicts"] = [],
	unknownSeats: THoldRejection["unknownSeats"] = [],
): THoldResult => ({ ok: false, code, conflicts, unknownSeats });

export const holdSeats = (store: TInventoryStore, request: THoldRequest): THoldResult => {
	const legCount = store.legCount();
	if (!isValidSegment(request.fromSeq, request.toSeq, legCount)) {
		return rejected(ERROR_CODE.INVALID_SEGMENT);
	}
	const seats = store.readOccupancy(request.now);
	const unknown = unknownLabels(seats, request.seats);
	if (A.isNotEmpty(unknown)) {
		return rejected(ERROR_CODE.UNKNOWN_SEAT, [], unknown);
	}
	const mask = segmentMask(request.fromSeq, request.toSeq);
	const conflicts = findConflicts(seats, request.seats, mask, null);
	if (A.isNotEmpty(conflicts)) {
		return rejected(ERROR_CODE.SEAT_UNAVAILABLE, conflicts);
	}
	const hold: THoldRecord = {
		holdId: request.holdId,
		fromSeq: request.fromSeq,
		toSeq: request.toSeq,
		legMask: mask,
		status: HOLD_STATUS.ACTIVE,
		expiresAt: request.now + request.ttlMs,
		createdAt: request.now,
		seats: request.seats,
	};
	store.insertHold(hold);
	return {
		ok: true,
		holdId: hold.holdId,
		seats: hold.seats,
		expiresAt: hold.expiresAt,
		legLoadsBefore: legLoads(seats, legCount),
		seatCount: A.length(seats),
	};
};

const sell = (store: TInventoryStore, hold: THoldRecord, seats: readonly string[], now: number): void => {
	store.replaceHoldSeats(hold.holdId, seats);
	store.insertSales(hold.holdId, seats, hold.legMask, now);
	store.setHoldStatus(hold.holdId, HOLD_STATUS.CONFIRMED);
};

const confirmActive = (store: TInventoryStore, hold: THoldRecord, now: number): TConfirmResult => {
	sell(store, hold, hold.seats, now);
	return { outcome: CONFIRM_OUTCOME.CONFIRMED, seats: hold.seats };
};

const confirmLate = (store: TInventoryStore, hold: THoldRecord, now: number): TConfirmResult => {
	const seats = allocateSeats({
		seats: store.readOccupancy(now),
		requestMask: hold.legMask,
		count: A.length(hold.seats),
		preferred: hold.seats,
		excludeHoldId: hold.holdId,
	});
	if (seats === null) {
		return { outcome: CONFIRM_OUTCOME.UNAVAILABLE, seats: hold.seats };
	}
	sell(store, hold, seats, now);
	const sameSeats = A.every(seats, (label) => A.includes(hold.seats, label));
	return { outcome: sameSeats ? CONFIRM_OUTCOME.REACQUIRED : CONFIRM_OUTCOME.REASSIGNED, seats };
};

export const confirmHold = (store: TInventoryStore, holdId: string, now: number): TConfirmResult | null => {
	const hold = store.readHold(holdId);
	if (hold === null) {
		return null;
	}
	return match(hold.status)
		.with(HOLD_STATUS.CONFIRMED, () => ({ outcome: CONFIRM_OUTCOME.CONFIRMED, seats: hold.seats }))
		.with(HOLD_STATUS.ACTIVE, () =>
			hold.expiresAt > now ? confirmActive(store, hold, now) : confirmLate(store, hold, now),
		)
		.with(HOLD_STATUS.EXPIRED, HOLD_STATUS.RELEASED, () => confirmLate(store, hold, now))
		.exhaustive();
};

export const releaseHold = (store: TInventoryStore, holdId: string): TReleaseResult => {
	const hold = store.readHold(holdId);
	const releasable = hold !== null && hold.status === HOLD_STATUS.ACTIVE;
	if (releasable) {
		store.setHoldStatus(holdId, HOLD_STATUS.RELEASED);
	}
	return { released: releasable };
};

export const segmentSummary = (
	store: TInventoryStore,
	fromSeq: number,
	toSeq: number,
	now: number,
	viewerHoldId: string | null,
): TSegmentSummary | null => {
	const legCount = store.legCount();
	if (!isValidSegment(fromSeq, toSeq, legCount)) {
		return null;
	}
	const seats = store.readOccupancy(now);
	const mask = segmentMask(fromSeq, toSeq);
	return {
		available: countFree(seats, mask),
		seatCount: A.length(seats),
		legLoads: legLoads(seats, legCount),
		seats: A.map(seats, (seat) => ({ label: seat.label, state: seatStateFor(seat, mask, viewerHoldId) })),
	};
};

export const applySeedSales = (
	store: TInventoryStore,
	sales: readonly TSeedSale[],
	now: number,
): TSeedSalesResult =>
	A.reduce(sales, { applied: [], rejected: [] } as TSeedSalesResult, (result, sale) => {
		const outcome = holdSeats(store, {
			holdId: sale.saleId,
			fromSeq: sale.fromSeq,
			toSeq: sale.toSeq,
			seats: sale.seats,
			ttlMs: 1,
			now,
		});
		if (!outcome.ok) {
			return { applied: result.applied, rejected: [...result.rejected, sale.saleId] };
		}
		confirmHold(store, sale.saleId, now);
		return { applied: [...result.applied, sale.saleId], rejected: result.rejected };
	});
