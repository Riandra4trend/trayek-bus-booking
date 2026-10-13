import type { TAdmissionStatus } from "./keys";

export type TAdmission = {
	status: TAdmissionStatus;
	roomId: string | null;
	ticketId: string | null;
	position: number;
	estimatedWaitSeconds: number;
	pollAfterSeconds: number;
	pass: string | null;
	passExpiresAt: number | null;
};

export type TWaitingRoomStats = {
	waiting: number;
	admitted: number;
	tokens: number;
	clearInSeconds: number;
};

export type TWaitingRoomView = {
	roomId: string;
	routeId: string;
	routeCode: string;
	routeName: string;
	serviceDate: string;
	configured: boolean;
	enabled: boolean;
	ratePerMinute: number;
	burst: number;
	stats: TWaitingRoomStats;
};

export type TWaitingRoomsResponse = {
	date: string;
	rooms: readonly TWaitingRoomView[];
};
