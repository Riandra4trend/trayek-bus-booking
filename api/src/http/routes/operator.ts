import {
	API_PATH,
	checkInInputSchema,
	operatorDateQuerySchema,
	revenueQuerySchema,
	seatBlockInputSchema,
	seatLabelSchema,
} from "@trayek/contracts";
import { Hono } from "hono";
import { listOperatorTrips, seatMatrix, tripManifest } from "../../operator/operator-service";
import { revenueSummary } from "../../operator/revenue-service";
import { setSeatBlocked } from "../../operator/seat-block-service";
import { requestDeps, type THonoEnv } from "../../platform/http/types";
import { parseBody, parseQuery } from "../../platform/http/validate";
import { checkIn } from "../../tickets/check-in-service";
import { PATH_PARAM, parsedParam, pathParam } from "../params";

export const operatorRoutes = new Hono<THonoEnv>();

operatorRoutes.get(API_PATH.OPERATOR_TRIPS, async (c) => {
	const query = parseQuery(c, operatorDateQuerySchema);
	return c.json(await listOperatorTrips(requestDeps(c), query.date));
});

operatorRoutes.get(API_PATH.OPERATOR_TRIP_MATRIX, async (c) =>
	c.json(await seatMatrix(requestDeps(c), pathParam(c, PATH_PARAM.TRIP_ID))),
);

operatorRoutes.get(API_PATH.OPERATOR_TRIP_MANIFEST, async (c) =>
	c.json(await tripManifest(requestDeps(c), pathParam(c, PATH_PARAM.TRIP_ID))),
);

operatorRoutes.put(API_PATH.OPERATOR_TRIP_SEAT, async (c) => {
	const seat = parsedParam(c, PATH_PARAM.SEAT, seatLabelSchema);
	const input = await parseBody(c, seatBlockInputSchema);
	return c.json(await setSeatBlocked(requestDeps(c), pathParam(c, PATH_PARAM.TRIP_ID), seat, input));
});

operatorRoutes.post(API_PATH.OPERATOR_CHECK_IN, async (c) => {
	const input = await parseBody(c, checkInInputSchema);
	return c.json(await checkIn(requestDeps(c), input));
});

operatorRoutes.get(API_PATH.OPERATOR_REVENUE, async (c) => {
	const query = parseQuery(c, revenueQuerySchema);
	return c.json(await revenueSummary(requestDeps(c), query.days));
});
