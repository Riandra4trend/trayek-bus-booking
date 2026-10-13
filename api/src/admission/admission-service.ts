import { ADMISSION_STATUS, ERROR_CODE, type TAdmission } from "@trayek/contracts";
import { match, P } from "ts-pattern";
import { loadTrip } from "../catalogue/trip-view";
import { requireSecret } from "../platform/config";
import { required } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { ID_PREFIX, newId } from "../platform/ids";
import { SECOND_MS, toEpochSeconds } from "../platform/time";
import { LOG_EVENT } from "../shared/log-events";
import { ADMISSION_PASS_VERSION, signAdmissionPass } from "./admission-pass";
import { activeRoom, roomStub, type TActiveRoom } from "./room-client";
import type { TRoomTicketState } from "./room-types";

export const POLL_INTERVAL = {
	MIN_MS: 2000,
	MAX_MS: 20000,
	SHARE_OF_WAIT: 4,
} as const;

export const OPEN_ADMISSION: TAdmission = {
	status: ADMISSION_STATUS.OPEN,
	roomId: null,
	ticketId: null,
	position: 0,
	estimatedWaitSeconds: 0,
	pollAfterSeconds: 0,
	pass: null,
	passExpiresAt: null,
};

export const pollAfterMs = (waitMs: number): number =>
	Math.min(
		POLL_INTERVAL.MAX_MS,
		Math.max(POLL_INTERVAL.MIN_MS, Math.ceil(waitMs / POLL_INTERVAL.SHARE_OF_WAIT)),
	);

const toSeconds = (ms: number): number => Math.ceil(ms / SECOND_MS);

const waitingView = (room: TActiveRoom, state: TRoomTicketState): TAdmission => ({
	status: ADMISSION_STATUS.WAITING,
	roomId: room.roomId,
	ticketId: state.ticketId,
	position: state.position,
	estimatedWaitSeconds: toSeconds(state.waitMs),
	pollAfterSeconds: toSeconds(pollAfterMs(state.waitMs)),
	pass: null,
	passExpiresAt: null,
});

const admittedView = async (
	deps: TRequestDeps,
	room: TActiveRoom,
	ticketId: string,
	admittedAt: number,
): Promise<TAdmission> => {
	const passExpiresAt = admittedAt + deps.config.admissionPassTtlMs;
	const base = { ...OPEN_ADMISSION, roomId: room.roomId, ticketId, passExpiresAt };
	if (passExpiresAt <= deps.now) {
		return { ...base, status: ADMISSION_STATUS.EXPIRED };
	}
	const pass = await signAdmissionPass(requireSecret(deps.env.ADMISSION_SECRET), {
		v: ADMISSION_PASS_VERSION,
		room: room.roomId,
		tid: ticketId,
		exp: toEpochSeconds(passExpiresAt),
	});
	return { ...base, status: ADMISSION_STATUS.ADMITTED, pass };
};

const toAdmission = (deps: TRequestDeps, room: TActiveRoom, state: TRoomTicketState): Promise<TAdmission> =>
	match(state.admittedAt)
		.with(P.number, (admittedAt) => admittedView(deps, room, state.ticketId, admittedAt))
		.otherwise(() => Promise.resolve(waitingView(room, state)));

export const enterWaitingRoom = async (deps: TRequestDeps, tripId: string): Promise<TAdmission> => {
	const room = activeRoom(await loadTrip(deps.env.DB, tripId));
	if (room === null) {
		return OPEN_ADMISSION;
	}
	const state = await roomStub(deps.env, room.roomId).enter(room.rate, newId(ID_PREFIX.ADMISSION), deps.now);
	deps.logger.info(LOG_EVENT.ADMISSION_ENTERED, {
		room_id: room.roomId,
		admitted: state.admittedAt !== null,
		position: state.position,
	});
	return toAdmission(deps, room, state);
};

export const admissionStatus = async (
	deps: TRequestDeps,
	tripId: string,
	ticketId: string,
): Promise<TAdmission> => {
	const room = activeRoom(await loadTrip(deps.env.DB, tripId));
	if (room === null) {
		return OPEN_ADMISSION;
	}
	const state = required(
		await roomStub(deps.env, room.roomId).ticket(room.rate, ticketId, deps.now),
		ERROR_CODE.ADMISSION_TICKET_NOT_FOUND,
	);
	return toAdmission(deps, room, state);
};
