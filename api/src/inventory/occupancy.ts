import { A } from "@mobily/ts-belt";
import { SEAT_STATE, type TSeatConflict, type TSeatState } from "@trayek/contracts";
import { match } from "ts-pattern";
import { EMPTY_MASK, hasLeg, overlaps, unionOf } from "./bitmask";
import type { TLegCount, TMaskRef, TSeatOccupancy } from "./types";

const masksOf = (refs: readonly TMaskRef[], excludeRef: string | null): number =>
	unionOf(
		A.map(
			A.filter(refs, (entry) => entry.ref !== excludeRef),
			(entry) => entry.legMask,
		),
	);

export const soldMaskOf = (seat: TSeatOccupancy): number => masksOf(seat.sales, null);

export const heldMaskOf = (seat: TSeatOccupancy, excludeHoldId: string | null): number =>
	masksOf(seat.holds, excludeHoldId);

export const seatConflict = (
	seat: TSeatOccupancy,
	requestMask: number,
	excludeHoldId: string | null,
): TSeatConflict | null =>
	match({
		blocked: seat.blocked,
		sold: overlaps(soldMaskOf(seat), requestMask),
		held: overlaps(heldMaskOf(seat, excludeHoldId), requestMask),
	})
		.with({ blocked: true }, () => ({ seat: seat.label, reason: SEAT_STATE.BLOCKED }))
		.with({ sold: true }, () => ({ seat: seat.label, reason: SEAT_STATE.SOLD }))
		.with({ held: true }, () => ({ seat: seat.label, reason: SEAT_STATE.HELD }))
		.otherwise((): TSeatConflict | null => null);

export const isSeatFree = (
	seat: TSeatOccupancy,
	requestMask: number,
	excludeHoldId: string | null,
): boolean => seatConflict(seat, requestMask, excludeHoldId) === null;

export const findConflicts = (
	seats: readonly TSeatOccupancy[],
	labels: readonly string[],
	requestMask: number,
	excludeHoldId: string | null,
): readonly TSeatConflict[] =>
	A.filterMap(
		A.filter(seats, (seat) => A.includes(labels, seat.label)),
		(seat) => seatConflict(seat, requestMask, excludeHoldId) ?? undefined,
	);

export const unknownLabels = (
	seats: readonly TSeatOccupancy[],
	labels: readonly string[],
): readonly string[] => A.reject(labels, (label) => A.some(seats, (seat) => seat.label === label));

export const seatStateFor = (
	seat: TSeatOccupancy,
	requestMask: number,
	viewerHoldId: string | null,
): TSeatState => {
	const viewerHold = A.find(seat.holds, (entry) => entry.ref === viewerHoldId);
	const holdsViewer = viewerHold !== undefined && viewerHold !== null;
	return match({
		blocked: seat.blocked,
		sold: overlaps(soldMaskOf(seat), requestMask),
		yours: holdsViewer && overlaps(viewerHold.legMask, requestMask),
		held: overlaps(heldMaskOf(seat, viewerHoldId), requestMask),
	})
		.with({ blocked: true }, () => SEAT_STATE.BLOCKED)
		.with({ sold: true }, () => SEAT_STATE.SOLD)
		.with({ yours: true }, () => SEAT_STATE.YOURS)
		.with({ held: true }, () => SEAT_STATE.HELD)
		.otherwise(() => SEAT_STATE.AVAILABLE);
};

export const countFree = (seats: readonly TSeatOccupancy[], requestMask: number): number =>
	A.length(A.filter(seats, (seat) => isSeatFree(seat, requestMask, null)));

const isSoldOn = (seat: TSeatOccupancy, legIndex: number): boolean => hasLeg(soldMaskOf(seat), legIndex);

const isHeldOn = (seat: TSeatOccupancy, legIndex: number): boolean =>
	!isSoldOn(seat, legIndex) && hasLeg(heldMaskOf(seat, null), legIndex);

export const legLoads = (seats: readonly TSeatOccupancy[], legCount: number): readonly TLegCount[] =>
	A.makeWithIndex(legCount, (legIndex) => ({
		sold: A.length(A.filter(seats, (seat) => isSoldOn(seat, legIndex))),
		held: A.length(A.filter(seats, (seat) => isHeldOn(seat, legIndex))),
		blocked: A.length(
			A.filter(seats, (seat) => seat.blocked && !isSoldOn(seat, legIndex) && !isHeldOn(seat, legIndex)),
		),
	}));

export const occupyingRefs = (seat: TSeatOccupancy): readonly string[] =>
	A.uniq([...A.map(seat.sales, (entry) => entry.ref), ...A.map(seat.holds, (entry) => entry.ref)]);

export const isResold = (seat: TSeatOccupancy): boolean =>
	A.length(seat.sales) > 1 && soldMaskOf(seat) !== EMPTY_MASK;
