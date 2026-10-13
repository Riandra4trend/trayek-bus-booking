import {
	API_PATH,
	BOOKING_STATUS,
	ERROR_CODE,
	fillPath,
	HEADER,
	type TErrorEnvelope,
	type THealth,
} from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { APP_VERSION } from "../../src/version";
import { api, holdOk, holdSeats, readJson, sendJson, tokenHeader } from "../helpers/api";
import { createTrip } from "../helpers/fixtures";

describe("health", () => {
	it("serves the product version and echoes the request id", async () => {
		const response = await api(API_PATH.HEALTH, { headers: { [HEADER.REQUEST_ID]: "req-health-0001" } });
		expect(response.headers.get(HEADER.REQUEST_ID)).toBe("req-health-0001");
		expect(await readJson<THealth>(response)).toMatchObject({ status: "ok", version: APP_VERSION });
	});
});

describe("booking guards", () => {
	it("guards bookings with the access token and validates passengers", async () => {
		const trip = await createTrip();
		const held = await holdOk(trip.tripId, 0, 1, ["3A"]);
		const forbidden = await api(fillPath(API_PATH.BOOKING, { code: held.code }), {
			headers: tokenHeader("wrong-token"),
		});
		expect(forbidden.status).toBe(403);
		const mismatch = await sendJson(
			"PUT",
			fillPath(API_PATH.BOOKING_PASSENGERS, { code: held.code }),
			{
				contact: { name: "Penumpang Uji", phone: "081200001234", email: null },
				passengers: [{ seat: "3B", name: "Salah Kursi" }],
			},
			tokenHeader(held.token),
		);
		expect((await readJson<TErrorEnvelope>(mismatch)).error.code).toBe(ERROR_CODE.PASSENGERS_MISMATCH);
		const invalid = await sendJson(
			"PUT",
			fillPath(API_PATH.BOOKING_PASSENGERS, { code: held.code }),
			{ contact: {} },
			tokenHeader(held.token),
		);
		expect(invalid.status).toBe(422);
		expect((await readJson<TErrorEnvelope>(invalid)).error.code).toBe(ERROR_CODE.VALIDATION_ERROR);
	});

	it("refuses sales once the boarding stop is inside the cutoff", async () => {
		const trip = await createTrip({ departsInMs: 5 * 60 * 1000 });
		const response = await holdSeats(trip.tripId, 0, 1, ["1A"]);
		expect((await readJson<TErrorEnvelope>(response)).error.code).toBe(ERROR_CODE.TRIP_CLOSED);
		expect((await holdSeats(trip.tripId, 1, 2, ["1A"])).status).toBe(201);
	});

	it("releases a cancelled hold for other riders", async () => {
		const trip = await createTrip();
		const held = await holdOk(trip.tripId, 0, 3, ["1C"]);
		const cancelled = await api(fillPath(API_PATH.BOOKING_HOLD, { code: held.code }), {
			method: "DELETE",
			headers: tokenHeader(held.token),
		});
		expect((await readJson<{ status: string }>(cancelled)).status).toBe(BOOKING_STATUS.CANCELLED);
		expect((await holdSeats(trip.tripId, 0, 3, ["1C"])).status).toBe(201);
	});
});
