import { A } from "@mobily/ts-belt";
import {
	ADMISSION_LIMIT,
	ERROR_CODE,
	type TSurgeInput,
	type TWaitingRoomInput,
	type TWaitingRoomStats,
	type TWaitingRoomsResponse,
	type TWaitingRoomView,
} from "@trayek/contracts";
import { SQL_FLAG } from "../inventory/inventory-schema";
import { ensure, required } from "../platform/errors";
import type { TRequestDeps } from "../platform/http/types";
import { SECOND_MS } from "../platform/time";
import { LOG_EVENT } from "../shared/log-events";
import { rateOf, roomIdOf, roomStub } from "./room-client";
import { findRoomRow, listRoomRows, type TRoomRow, upsertRoom } from "./room-repo";
import type { TRoomSettings, TRoomStats } from "./room-types";

type TStoredSettings = TRoomSettings & { configured: boolean };

const settingsOf = (row: TRoomRow): TStoredSettings => ({
	configured: row.enabled !== null,
	enabled: row.enabled === SQL_FLAG.TRUE,
	ratePerMinute: row.rate_per_minute ?? ADMISSION_LIMIT.DEFAULT_RATE_PER_MINUTE,
	burst: row.burst ?? ADMISSION_LIMIT.DEFAULT_BURST,
});

const toWireStats = (stats: TRoomStats): TWaitingRoomStats => ({
	waiting: stats.waiting,
	admitted: stats.admitted,
	tokens: stats.tokens,
	clearInSeconds: Math.ceil(stats.clearInMs / SECOND_MS),
});

const idleStats = (settings: TRoomSettings): TWaitingRoomStats => ({
	waiting: 0,
	admitted: 0,
	tokens: settings.burst,
	clearInSeconds: 0,
});

const viewOf = async (deps: TRequestDeps, row: TRoomRow, serviceDate: string): Promise<TWaitingRoomView> => {
	const settings = settingsOf(row);
	const roomId = roomIdOf(row.route_id, serviceDate);
	const stats = settings.configured
		? toWireStats(await roomStub(deps.env, roomId).stats(rateOf(settings), deps.now))
		: idleStats(settings);
	return {
		roomId,
		routeId: row.route_id,
		routeCode: row.route_code,
		routeName: row.route_name,
		serviceDate,
		configured: settings.configured,
		enabled: settings.enabled,
		ratePerMinute: settings.ratePerMinute,
		burst: settings.burst,
		stats,
	};
};

const loadRow = async (deps: TRequestDeps, routeId: string, serviceDate: string): Promise<TRoomRow> =>
	required(await findRoomRow(deps.env.DB, routeId, serviceDate), ERROR_CODE.ROUTE_NOT_FOUND);

export const listWaitingRooms = async (
	deps: TRequestDeps,
	serviceDate: string,
): Promise<TWaitingRoomsResponse> => {
	const rows = await listRoomRows(deps.env.DB, serviceDate);
	return {
		date: serviceDate,
		rooms: await Promise.all(A.map(rows, (row) => viewOf(deps, row, serviceDate))),
	};
};

export const configureWaitingRoom = async (
	deps: TRequestDeps,
	routeId: string,
	serviceDate: string,
	input: TWaitingRoomInput,
): Promise<TWaitingRoomView> => {
	await loadRow(deps, routeId, serviceDate);
	await upsertRoom(deps.env.DB, routeId, serviceDate, input, deps.now);
	deps.logger.info(LOG_EVENT.WAITING_ROOM_CONFIGURED, {
		room_id: roomIdOf(routeId, serviceDate),
		enabled: input.enabled,
		rate_per_minute: input.ratePerMinute,
		burst: input.burst,
	});
	return viewOf(deps, await loadRow(deps, routeId, serviceDate), serviceDate);
};

export const surgeWaitingRoom = async (
	deps: TRequestDeps,
	routeId: string,
	serviceDate: string,
	input: TSurgeInput,
): Promise<TWaitingRoomView> => {
	ensure(deps.config.demoMode, ERROR_CODE.DEMO_DISABLED);
	const row = await loadRow(deps, routeId, serviceDate);
	const settings = settingsOf(row);
	ensure(settings.enabled, ERROR_CODE.WAITING_ROOM_DISABLED);
	const roomId = roomIdOf(routeId, serviceDate);
	await roomStub(deps.env, roomId).surge(rateOf(settings), input.arrivals, deps.now);
	deps.logger.info(LOG_EVENT.WAITING_ROOM_SURGE, { room_id: roomId, arrivals: input.arrivals });
	return viewOf(deps, row, serviceDate);
};
