import {
	API_PATH,
	HEADER,
	holdInputSchema,
	passengersInputSchema,
	paymentCreateSchema,
} from "@trayek/contracts";
import { Hono } from "hono";
import { requireAdmission } from "../../admission/admission-gate";
import { loadAuthorizedBooking, loadBookingView } from "../../bookings/booking-view";
import { holdTripSeats } from "../../bookings/hold-service";
import { cancelBooking, savePassengers } from "../../bookings/passenger-service";
import { loadTrip } from "../../catalogue/trip-view";
import { createMockProvider } from "../../payments/mock-provider";
import { startPayment } from "../../payments/payment-service";
import { requestDeps, type THonoEnv } from "../../platform/http/types";
import { parseBody } from "../../platform/http/validate";
import { listTickets } from "../../tickets/ticket-service";
import { bookingCodeParam, PATH_PARAM, pathParam } from "../params";

export const bookingRoutes = new Hono<THonoEnv>();

const CREATED = 201;

bookingRoutes.post(API_PATH.TRIP_HOLDS, async (c) => {
	const deps = requestDeps(c);
	const input = await parseBody(c, holdInputSchema);
	const trip = await loadTrip(deps.env.DB, pathParam(c, PATH_PARAM.TRIP_ID));
	await requireAdmission(deps, trip, c.req.header(HEADER.ADMISSION_PASS));
	return c.json(await holdTripSeats(deps, trip, input), CREATED);
});

bookingRoutes.get(API_PATH.BOOKING, async (c) => {
	const booking = await loadAuthorizedBooking(c, bookingCodeParam(c));
	return c.json(await loadBookingView(c.env.DB, booking, Date.now()));
});

bookingRoutes.delete(API_PATH.BOOKING_HOLD, async (c) => {
	const booking = await loadAuthorizedBooking(c, bookingCodeParam(c));
	return c.json(await cancelBooking(requestDeps(c), booking));
});

bookingRoutes.put(API_PATH.BOOKING_PASSENGERS, async (c) => {
	const booking = await loadAuthorizedBooking(c, bookingCodeParam(c));
	const input = await parseBody(c, passengersInputSchema);
	return c.json(await savePassengers(requestDeps(c), booking, input));
});

bookingRoutes.post(API_PATH.BOOKING_PAYMENTS, async (c) => {
	const booking = await loadAuthorizedBooking(c, bookingCodeParam(c));
	const input = await parseBody(c, paymentCreateSchema);
	return c.json(await startPayment(requestDeps(c), createMockProvider(), booking, input.method), CREATED);
});

bookingRoutes.get(API_PATH.BOOKING_TICKETS, async (c) => {
	const booking = await loadAuthorizedBooking(c, bookingCodeParam(c));
	return c.json(await listTickets(requestDeps(c), booking));
});
