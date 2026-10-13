import {
	API_PATH,
	admissionTicketIdSchema,
	operatorDateQuerySchema,
	routeIdSchema,
	serviceDateSchema,
	surgeInputSchema,
	waitingRoomInputSchema,
} from "@trayek/contracts";
import { Hono } from "hono";
import { admissionStatus, enterWaitingRoom } from "../../admission/admission-service";
import { configureWaitingRoom, listWaitingRooms, surgeWaitingRoom } from "../../admission/room-service";
import { requestDeps, type THonoEnv } from "../../platform/http/types";
import { parseBody, parseQuery } from "../../platform/http/validate";
import { PATH_PARAM, parsedParam, pathParam } from "../params";

export const admissionRoutes = new Hono<THonoEnv>();

admissionRoutes.post(API_PATH.TRIP_ADMISSION, async (c) =>
	c.json(await enterWaitingRoom(requestDeps(c), pathParam(c, PATH_PARAM.TRIP_ID))),
);

admissionRoutes.get(API_PATH.TRIP_ADMISSION_TICKET, async (c) => {
	const ticketId = parsedParam(c, PATH_PARAM.TICKET_ID, admissionTicketIdSchema);
	return c.json(await admissionStatus(requestDeps(c), pathParam(c, PATH_PARAM.TRIP_ID), ticketId));
});

admissionRoutes.get(API_PATH.OPERATOR_WAITING_ROOMS, async (c) => {
	const query = parseQuery(c, operatorDateQuerySchema);
	return c.json(await listWaitingRooms(requestDeps(c), query.date));
});

admissionRoutes.put(API_PATH.OPERATOR_WAITING_ROOM, async (c) => {
	const routeId = parsedParam(c, PATH_PARAM.ROUTE_ID, routeIdSchema);
	const serviceDate = parsedParam(c, PATH_PARAM.DATE, serviceDateSchema);
	const input = await parseBody(c, waitingRoomInputSchema);
	return c.json(await configureWaitingRoom(requestDeps(c), routeId, serviceDate, input));
});

admissionRoutes.post(API_PATH.DEV_WAITING_ROOM_SURGE, async (c) => {
	const routeId = parsedParam(c, PATH_PARAM.ROUTE_ID, routeIdSchema);
	const serviceDate = parsedParam(c, PATH_PARAM.DATE, serviceDateSchema);
	const input = await parseBody(c, surgeInputSchema);
	return c.json(await surgeWaitingRoom(requestDeps(c), routeId, serviceDate, input));
});
