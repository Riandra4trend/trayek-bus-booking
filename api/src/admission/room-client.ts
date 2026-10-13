import type { TEnv } from "../env";
import type { TRoomSettings } from "./room-types";
import type { TBucketRate } from "./token-bucket";
import type { WaitingRoom } from "./waiting-room";

const ROOM_ID_SEPARATOR = "_";

export type TActiveRoom = {
	roomId: string;
	rate: TBucketRate;
};

export type TRoomScope = {
	routeId: string;
	serviceDate: string;
	waitingRoom: TRoomSettings | null;
};

export const roomIdOf = (routeId: string, serviceDate: string): string =>
	`${routeId}${ROOM_ID_SEPARATOR}${serviceDate}`;

export const rateOf = (settings: TRoomSettings): TBucketRate => ({
	ratePerMinute: settings.ratePerMinute,
	burst: settings.burst,
});

export const activeRoom = (scope: TRoomScope): TActiveRoom | null =>
	scope.waitingRoom?.enabled === true
		? { roomId: roomIdOf(scope.routeId, scope.serviceDate), rate: rateOf(scope.waitingRoom) }
		: null;

export const roomStub = (env: TEnv, roomId: string): DurableObjectStub<WaitingRoom> =>
	env.WAITING_ROOM.get(env.WAITING_ROOM.idFromName(roomId));
