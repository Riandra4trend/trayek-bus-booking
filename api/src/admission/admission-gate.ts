import { ERROR_CODE } from "@trayek/contracts";
import type { TTripRecord } from "../catalogue/catalogue-repo";
import { requireSecret } from "../platform/config";
import { appError } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { toEpochSeconds } from "../platform/time";
import { LOG_EVENT } from "../shared/log-events";
import { verifyAdmissionPass } from "./admission-pass";
import { activeRoom } from "./room-client";

export const requireAdmission = async (
	deps: TRequestDeps,
	trip: TTripRecord,
	passHeader: string | undefined,
): Promise<void> => {
	const room = activeRoom(trip);
	if (room === null) {
		return;
	}
	const verdict = await verifyAdmissionPass(
		requireSecret(deps.env.ADMISSION_SECRET),
		passHeader,
		room.roomId,
		toEpochSeconds(deps.now),
	);
	if (!verdict.ok) {
		deps.logger.info(LOG_EVENT.ADMISSION_REJECTED, {
			trip_id: trip.id,
			room_id: room.roomId,
			reason: verdict.failure,
		});
		throw appError(ERROR_CODE.ADMISSION_REQUIRED, { roomId: room.roomId, reason: verdict.failure });
	}
};
