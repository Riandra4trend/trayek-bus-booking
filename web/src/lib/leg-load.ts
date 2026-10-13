import type { TLegLoad } from "@trayek/contracts";

export const freeSeatsOn = (leg: TLegLoad): number =>
	Math.max(0, leg.capacity - leg.sold - leg.held - leg.blocked);

export const hasBlockedSeats = (leg: TLegLoad): boolean => leg.blocked > 0;
