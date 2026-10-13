import { A } from "@mobily/ts-belt";
import { ERROR_CODE } from "@trayek/contracts";
import { match, P } from "ts-pattern";
import type { TInventoryStore } from "./inventory-store";
import { occupyingRefs } from "./occupancy";
import type { TSeatBlockOutcome, TSeatOccupancy } from "./types";

const decide = (seat: TSeatOccupancy | undefined, label: string, blocked: boolean): TSeatBlockOutcome =>
	match(seat)
		.with(P.nullish, (): TSeatBlockOutcome => ({ ok: false, code: ERROR_CODE.UNKNOWN_SEAT, refs: [] }))
		.otherwise((found): TSeatBlockOutcome => {
			const refs = occupyingRefs(found);
			return blocked && A.isNotEmpty(refs)
				? { ok: false, code: ERROR_CODE.SEAT_OCCUPIED, refs }
				: { ok: true, seat: label, blocked };
		});

export const setSeatBlock = (
	store: TInventoryStore,
	label: string,
	blocked: boolean,
	now: number,
): TSeatBlockOutcome => {
	const seat = A.find(store.readOccupancy(now), (candidate) => candidate.label === label) ?? undefined;
	const outcome = decide(seat, label, blocked);
	if (outcome.ok) {
		store.setSeatBlocked(label, blocked);
	}
	return outcome;
};

export const blockSeats = (store: TInventoryStore, labels: readonly string[], now: number): void => {
	A.forEach(labels, (label) => {
		setSeatBlock(store, label, true, now);
	});
};
