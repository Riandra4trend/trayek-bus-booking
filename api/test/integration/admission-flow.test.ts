import { A } from "@mobily/ts-belt";
import {
	ADMISSION_STATUS,
	API_PATH,
	ERROR_CODE,
	fillPath,
	LAYOUT_CODE,
	type TAdmission,
	type TErrorEnvelope,
	type TTripDetail,
	type TWaitingRoomInput,
	type TWaitingRoomView,
} from "@trayek/contracts";
import { describe, expect, it, vi } from "vitest";
import { DAY_MS } from "../../src/platform/time";
import { api, HTTP_METHOD, holdSeats, passHeader, readJson, sendJson } from "../helpers/api";
import { createTrip, type TTripFixture } from "../helpers/fixtures";

const gatedTrip = async (
	dayOffset: number,
	settings: Omit<TWaitingRoomInput, "enabled">,
): Promise<TTripFixture> => {
	const trip = await createTrip({ departsInMs: dayOffset * DAY_MS, layoutCode: LAYOUT_CODE.EXECUTIVE_32 });
	const room = { routeId: trip.routeId, date: trip.serviceDate };
	const response = await sendJson(HTTP_METHOD.PUT, fillPath(API_PATH.OPERATOR_WAITING_ROOM, room), {
		enabled: true,
		...settings,
	});
	expect(response.status).toBe(200);
	return trip;
};

const enter = async (tripId: string): Promise<TAdmission> =>
	readJson<TAdmission>(await sendJson(HTTP_METHOD.POST, fillPath(API_PATH.TRIP_ADMISSION, { tripId }), {}));

const status = async (tripId: string, ticketId: string): Promise<Response> =>
	api(fillPath(API_PATH.TRIP_ADMISSION_TICKET, { tripId, ticketId }));

describe("waiting room admission over HTTP", () => {
	it("leaves trips without an active waiting room open to every rider", async () => {
		const trip = await createTrip({ departsInMs: 20 * DAY_MS, layoutCode: LAYOUT_CODE.EXECUTIVE_32 });
		expect((await enter(trip.tripId)).status).toBe(ADMISSION_STATUS.OPEN);
		const detail = await readJson<TTripDetail>(await api(fillPath(API_PATH.TRIP, { tripId: trip.tripId })));
		expect(detail.queueActive).toBe(false);
		expect((await holdSeats(trip.tripId, 0, 1, ["1A"])).status).toBe(201);
	});

	it("requires a valid admission pass to hold seats while the room is active", async () => {
		const trip = await gatedTrip(21, { ratePerMinute: 1, burst: 1 });
		const detail = await readJson<TTripDetail>(await api(fillPath(API_PATH.TRIP, { tripId: trip.tripId })));
		expect(detail.queueActive).toBe(true);

		const refused = await holdSeats(trip.tripId, 0, 2, ["2A"]);
		expect(refused.status).toBe(428);
		expect((await readJson<TErrorEnvelope>(refused)).error).toMatchObject({
			code: ERROR_CODE.ADMISSION_REQUIRED,
			details: { reason: "missing" },
		});

		const admitted = await enter(trip.tripId);
		expect(admitted.status).toBe(ADMISSION_STATUS.ADMITTED);
		const pass = admitted.pass ?? "";
		const tampered = `${pass.slice(0, -4)}AAAA`;
		expect((await holdSeats(trip.tripId, 0, 2, ["2A"], passHeader(tampered))).status).toBe(428);
		expect((await holdSeats(trip.tripId, 0, 2, ["2A"], passHeader(pass))).status).toBe(201);
	});

	it("queues the next rider and admits them once the bucket refills", async () => {
		const trip = await gatedTrip(22, { ratePerMinute: 60, burst: 1 });
		expect((await enter(trip.tripId)).status).toBe(ADMISSION_STATUS.ADMITTED);
		const waiting = await enter(trip.tripId);
		expect(waiting).toMatchObject({ status: ADMISSION_STATUS.WAITING, position: 1, pass: null });
		expect(waiting.pollAfterSeconds).toBeGreaterThanOrEqual(2);
		const ticketId = waiting.ticketId ?? "";
		await vi.waitFor(
			async () => {
				const polled = await readJson<TAdmission>(await status(trip.tripId, ticketId));
				expect(polled.status).toBe(ADMISSION_STATUS.ADMITTED);
				expect(polled.pass).not.toBeNull();
			},
			{ timeout: 5000, interval: 200 },
		);
	});

	it("refuses a pass issued for another day's room", async () => {
		const earlier = await gatedTrip(23, { ratePerMinute: 60, burst: 5 });
		const later = await gatedTrip(24, { ratePerMinute: 60, burst: 5 });
		const pass = (await enter(earlier.tripId)).pass ?? "";
		const response = await holdSeats(later.tripId, 0, 1, ["3A"], passHeader(pass));
		expect(response.status).toBe(428);
		expect((await readJson<TErrorEnvelope>(response)).error.details).toMatchObject({ reason: "wrong_room" });
	});

	it("reports unknown tickets and malformed ids as errors", async () => {
		const trip = await gatedTrip(25, { ratePerMinute: 60, burst: 5 });
		expect((await status(trip.tripId, "adm_UNKNOWNTICKET")).status).toBe(404);
		expect((await status(trip.tripId, "bad id!")).status).toBe(422);
	});

	it("shows live stats to the operator and lets a demo surge build a queue", async () => {
		const trip = await gatedTrip(26, { ratePerMinute: 1, burst: 5 });
		const room = { routeId: trip.routeId, date: trip.serviceDate };
		const surged = await readJson<TWaitingRoomView>(
			await sendJson(HTTP_METHOD.POST, fillPath(API_PATH.DEV_WAITING_ROOM_SURGE, room), { arrivals: 25 }),
		);
		expect(surged).toMatchObject({ enabled: true, stats: { admitted: 5, waiting: 20, tokens: 0 } });
		expect((await enter(trip.tripId)).position).toBe(21);

		const listed = await readJson<{ rooms: readonly TWaitingRoomView[] }>(
			await api(`${API_PATH.OPERATOR_WAITING_ROOMS}?date=${trip.serviceDate}`),
		);
		const view = A.find(listed.rooms, (candidate) => candidate.routeId === trip.routeId);
		expect(view?.stats.waiting).toBe(21);

		await sendJson(HTTP_METHOD.PUT, fillPath(API_PATH.OPERATOR_WAITING_ROOM, room), {
			enabled: false,
			ratePerMinute: 1,
			burst: 5,
		});
		const disabled = await sendJson(HTTP_METHOD.POST, fillPath(API_PATH.DEV_WAITING_ROOM_SURGE, room), {
			arrivals: 5,
		});
		expect(disabled.status).toBe(409);
		expect((await enter(trip.tripId)).status).toBe(ADMISSION_STATUS.OPEN);
	});
});
