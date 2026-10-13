import { A, D } from "@mobily/ts-belt";
import { seatRowOf } from "@trayek/contracts";
import { isSeatFree } from "./occupancy";
import type { TSeatOccupancy } from "./types";

export type TAllocationRequest = {
	seats: readonly TSeatOccupancy[];
	requestMask: number;
	count: number;
	preferred: readonly string[];
	excludeHoldId: string | null;
};

const freeSeats = (request: TAllocationRequest): readonly TSeatOccupancy[] =>
	A.sortBy(
		A.filter(request.seats, (seat) => isSeatFree(seat, request.requestMask, request.excludeHoldId)),
		(seat) => seat.position,
	);

const labelsOf = (seats: readonly TSeatOccupancy[]): readonly string[] => A.map(seats, (seat) => seat.label);

const sameRowGroup = (free: readonly TSeatOccupancy[], count: number): readonly string[] | null => {
	const rows = A.filterMap(
		D.values(A.groupBy(free, (seat) => String(seatRowOf(seat.label)))),
		(seatsInRow) => (seatsInRow === undefined ? undefined : [...seatsInRow]),
	);
	const group = A.find(
		A.sortBy(rows, (seatsInRow) => A.head(seatsInRow)?.position ?? 0),
		(seatsInRow) => A.length(seatsInRow) >= count,
	);
	return group === undefined || group === null ? null : labelsOf(A.take(group, count));
};

export const allocateSeats = (request: TAllocationRequest): readonly string[] | null => {
	const free = freeSeats(request);
	const freeLabels = labelsOf(free);
	const preferredFree = A.every(request.preferred, (label) => A.includes(freeLabels, label));
	if (A.length(request.preferred) === request.count && preferredFree) {
		return request.preferred;
	}
	if (A.length(free) < request.count) {
		return null;
	}
	return sameRowGroup(free, request.count) ?? A.take(freeLabels, request.count);
};
