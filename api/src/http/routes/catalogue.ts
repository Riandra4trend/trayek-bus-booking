import {
	API_PATH,
	ERROR_CODE,
	HEADER,
	searchQuerySchema,
	segmentQuerySchema,
	type TSeatMap,
} from "@trayek/contracts";
import { Hono } from "hono";
import { findBookingByCode } from "../../bookings/booking-repo";
import { listCities } from "../../catalogue/catalogue-repo";
import { quoteFor, searchTrips } from "../../catalogue/search-service";
import { loadTrip, tripDetail } from "../../catalogue/trip-view";
import { inventoryConfig, inventoryStub } from "../../inventory/inventory-client";
import { sha256Hex } from "../../platform/encoding";
import { required } from "../../platform/errors";
import { requestDeps, type TAppContext, type THonoEnv } from "../../platform/http/types";
import { parseQuery } from "../../platform/http/validate";
import { PATH_PARAM, pathParam, QUERY_PARAM } from "../params";

export const catalogueRoutes = new Hono<THonoEnv>();

catalogueRoutes.get(API_PATH.CITIES, async (c) => c.json({ cities: await listCities(c.env.DB) }));

catalogueRoutes.get(API_PATH.SEARCH, async (c) =>
	c.json(await searchTrips(requestDeps(c), parseQuery(c, searchQuerySchema))),
);

catalogueRoutes.get(API_PATH.TRIP, async (c) =>
	c.json(tripDetail(await loadTrip(c.env.DB, pathParam(c, PATH_PARAM.TRIP_ID)))),
);

const viewerHoldId = async (c: TAppContext): Promise<string | null> => {
	const code = c.req.query(QUERY_PARAM.BOOKING);
	const token = c.req.header(HEADER.BOOKING_TOKEN);
	if (code === undefined || token === undefined) {
		return null;
	}
	const booking = await findBookingByCode(c.env.DB, code.toUpperCase());
	return booking !== null && booking.accessHash === (await sha256Hex(token)) ? booking.holdId : null;
};

catalogueRoutes.get(API_PATH.TRIP_SEATS, async (c) => {
	const deps = requestDeps(c);
	const segment = parseQuery(c, segmentQuerySchema);
	const trip = await loadTrip(c.env.DB, pathParam(c, PATH_PARAM.TRIP_ID));
	const summary = required(
		await inventoryStub(c.env, trip.id).summary(
			inventoryConfig(trip),
			segment.from,
			segment.to,
			deps.now,
			await viewerHoldId(c),
		),
		ERROR_CODE.INVALID_SEGMENT,
	);
	const body: TSeatMap = {
		tripId: trip.id,
		fromSeq: segment.from,
		toSeq: segment.to,
		seats: summary.seats,
		available: summary.available,
		fare: quoteFor(trip, segment.from, segment.to, summary.legLoads, summary.seatCount),
	};
	return c.json(body);
});
