import { A } from "@mobily/ts-belt";
import { ERROR_CODE, type TSeatBlockInput, type TSeatBlockResult } from "@trayek/contracts";
import { loadTrip } from "../catalogue/trip-view";
import { inventoryConfig, inventoryStub } from "../inventory/inventory-client";
import type { TSeatBlockOutcome } from "../inventory/types";
import { appError } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { LOG_EVENT } from "../shared/log-events";
import { bookingCodesByHold } from "./operator-repo";

type TSeatBlockRejection = Extract<TSeatBlockOutcome, { ok: false }>;

export type TSeatBlockDetails = {
	seat: string;
	bookings: readonly string[];
};

const rejectionDetails = async (
	deps: TRequestDeps,
	tripId: string,
	seat: string,
	rejection: TSeatBlockRejection,
): Promise<TSeatBlockDetails> => {
	if (rejection.code !== ERROR_CODE.SEAT_OCCUPIED) {
		return { seat, bookings: [] };
	}
	const codes = await bookingCodesByHold(deps.env.DB, tripId);
	return { seat, bookings: A.filterMap(rejection.refs, (ref) => codes.get(ref)) };
};

export const setSeatBlocked = async (
	deps: TRequestDeps,
	tripId: string,
	seat: string,
	input: TSeatBlockInput,
): Promise<TSeatBlockResult> => {
	const trip = await loadTrip(deps.env.DB, tripId);
	const outcome = await inventoryStub(deps.env, trip.id).block(
		inventoryConfig(trip),
		seat,
		input.blocked,
		deps.now,
	);
	if (!outcome.ok) {
		deps.logger.info(LOG_EVENT.SEAT_BLOCK_REJECTED, { trip_id: trip.id, seat, code: outcome.code });
		throw appError(outcome.code, await rejectionDetails(deps, trip.id, seat, outcome));
	}
	deps.logger.info(LOG_EVENT.SEAT_BLOCK_CHANGED, { trip_id: trip.id, seat, blocked: outcome.blocked });
	return { tripId: trip.id, seat: outcome.seat, blocked: outcome.blocked };
};
