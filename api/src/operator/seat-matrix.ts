import { A } from "@mobily/ts-belt";
import {
	SEAT_STATE,
	type TLegLoad,
	type TMatrixCell,
	type TMatrixRow,
	type TTripStop,
} from "@trayek/contracts";
import { match } from "ts-pattern";
import { hasLeg } from "../inventory/bitmask";
import { isResold, legLoads } from "../inventory/occupancy";
import type { TMaskRef, TSeatOccupancy } from "../inventory/types";

export type TBookingCodeLookup = (ref: string) => string | null;

const refOnLeg = (refs: readonly TMaskRef[], legIndex: number): TMaskRef | null =>
	A.find(refs, (entry) => hasLeg(entry.legMask, legIndex)) ?? null;

const cellFor = (seat: TSeatOccupancy, legIndex: number, codeOf: TBookingCodeLookup): TMatrixCell => {
	const sale = refOnLeg(seat.sales, legIndex);
	const hold = refOnLeg(seat.holds, legIndex);
	return match({ blocked: seat.blocked, sale, hold })
		.with({ blocked: true }, () => ({ state: SEAT_STATE.BLOCKED, bookingCode: null }))
		.when(
			(cell) => cell.sale !== null,
			() => ({ state: SEAT_STATE.SOLD, bookingCode: sale === null ? null : codeOf(sale.ref) }),
		)
		.when(
			(cell) => cell.hold !== null,
			() => ({ state: SEAT_STATE.HELD, bookingCode: hold === null ? null : codeOf(hold.ref) }),
		)
		.otherwise(() => ({ state: SEAT_STATE.AVAILABLE, bookingCode: null }));
};

export const matrixRows = (
	seats: readonly TSeatOccupancy[],
	legCount: number,
	codeOf: TBookingCodeLookup,
): readonly TMatrixRow[] =>
	A.map(seats, (seat) => ({
		label: seat.label,
		cells: A.makeWithIndex(legCount, (legIndex) => cellFor(seat, legIndex, codeOf)),
		resold: isResold(seat),
	}));

export const legLoadViews = (
	seats: readonly TSeatOccupancy[],
	stops: readonly TTripStop[],
	legCount: number,
): readonly TLegLoad[] =>
	A.mapWithIndex(legLoads(seats, legCount), (legIndex, load) => ({
		seq: legIndex,
		fromName: A.get(stops, legIndex)?.stopName ?? "",
		toName: A.get(stops, legIndex + 1)?.stopName ?? "",
		fromCity: A.get(stops, legIndex)?.cityName ?? "",
		toCity: A.get(stops, legIndex + 1)?.cityName ?? "",
		sold: load.sold,
		held: load.held,
		blocked: load.blocked,
		capacity: A.length(seats),
	}));
