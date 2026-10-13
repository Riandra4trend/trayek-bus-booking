import { A } from "@mobily/ts-belt";
import {
	API_PATH,
	BOOKING_STATUS,
	CHECK_IN_RESULT,
	ERROR_CODE,
	fillPath,
	PAYMENT_STATUS,
	SEAT_STATE,
	type TCheckInResponse,
	type TErrorEnvelope,
	type TManifest,
	type TSearchResponse,
	type TSeatMap,
	type TSeatMatrix,
	type TTicketsResponse,
} from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { HOUR_MS, isWeekendUpliftDay, wibDateOf } from "../../src/platform/time";
import {
	addPassengers,
	api,
	getBooking,
	HTTP_METHOD,
	holdOk,
	holdSeats,
	pay,
	readJson,
	sendJson,
	simulate,
	tokenHeader,
} from "../helpers/api";
import { createTrip } from "../helpers/fixtures";

const checkIn = (token: string, tripId: string, stopSeq: number): Promise<Response> =>
	sendJson(HTTP_METHOD.POST, API_PATH.OPERATOR_CHECK_IN, { token, tripId, stopSeq });

const stateOf = (seatMap: TSeatMap, label: string): string | undefined =>
	A.find(seatMap.seats, (seat) => seat.label === label)?.state;

describe("passenger booking flow", () => {
	it("searches, holds, pays, issues tickets and boards at the right stop", async () => {
		const trip = await createTrip();
		const boardingAt = trip.departsAt + HOUR_MS;
		const fare = isWeekendUpliftDay(boardingAt) ? 95000 : 90000;
		const search = await readJson<TSearchResponse>(
			await api(`${API_PATH.SEARCH}?from=TSB&to=TSD&date=${wibDateOf(boardingAt)}&pax=2`),
		);
		const result = A.find(search.trips, (candidate) => candidate.tripId === trip.tripId);
		expect(result).toMatchObject({
			seatsAvailable: 12,
			from: { seq: 1 },
			to: { seq: 3 },
			fare: { amount: fare },
		});

		const held = await holdOk(trip.tripId, 1, 3, ["2A", "2B"]);
		expect(held.booking).toMatchObject({
			status: BOOKING_STATUS.HELD,
			amount: 2 * fare,
			seats: ["2A", "2B"],
		});

		const seatMap = await readJson<TSeatMap>(
			await api(
				`${fillPath(API_PATH.TRIP_SEATS, { tripId: trip.tripId })}?from=1&to=3&booking=${held.code}`,
				{
					headers: tokenHeader(held.token),
				},
			),
		);
		expect(stateOf(seatMap, "2A")).toBe(SEAT_STATE.YOURS);
		const otherView = await readJson<TSeatMap>(
			await api(`${fillPath(API_PATH.TRIP_SEATS, { tripId: trip.tripId })}?from=0&to=1`),
		);
		expect(stateOf(otherView, "2A")).toBe(SEAT_STATE.AVAILABLE);

		expect((await addPassengers(held)).status).toBe(200);
		const payment = await pay(held);
		expect(payment.status).toBe(PAYMENT_STATUS.PENDING);
		expect(payment.qrisPayload).toContain(held.code);
		expect(payment.expiresAt).toBeLessThan(held.booking.expiresAt);

		const ack = await simulate(payment.id);
		expect(ack).toMatchObject({ applied: true, paymentStatus: PAYMENT_STATUS.PAID });
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.CONFIRMED);

		const tickets = await readJson<TTicketsResponse>(
			await api(fillPath(API_PATH.BOOKING_TICKETS, { code: held.code }), {
				headers: tokenHeader(held.token),
			}),
		);
		expect(tickets.tickets).toHaveLength(2);
		const token = A.get(tickets.tickets, 0)?.token ?? "";

		const wrongStop = await checkIn(token, trip.tripId, 0);
		expect(wrongStop.status).toBe(422);
		expect((await readJson<TErrorEnvelope>(wrongStop)).error.code).toBe(ERROR_CODE.TICKET_WRONG_STOP);

		const boarded = await readJson<TCheckInResponse>(await checkIn(token, trip.tripId, 1));
		expect(boarded).toMatchObject({
			result: CHECK_IN_RESULT.BOARDED,
			seat: "2A",
			fromName: "Terminal Uji B",
		});
		const repeat = await readJson<TCheckInResponse>(await checkIn(token, trip.tripId, 1));
		expect(repeat).toMatchObject({ result: CHECK_IN_RESULT.ALREADY_BOARDED, boardedAt: boarded.boardedAt });

		const tampered = await checkIn(`${token.slice(0, -4)}AAAA`, trip.tripId, 1);
		expect((await readJson<TErrorEnvelope>(tampered)).error.code).toBe(ERROR_CODE.TICKET_INVALID);
		const otherTrip = await checkIn(A.get(tickets.tickets, 1)?.token ?? "", "trip-another", 1);
		expect((await readJson<TErrorEnvelope>(otherTrip)).error.code).toBe(ERROR_CODE.TICKET_WRONG_TRIP);

		const manifest = await readJson<TManifest>(
			await api(fillPath(API_PATH.OPERATOR_TRIP_MANIFEST, { tripId: trip.tripId })),
		);
		const boardingStop = A.get(manifest.stops, 1);
		expect(A.map(boardingStop?.boarding ?? [], (entry) => entry.seat)).toEqual(["2A", "2B"]);
		expect(A.get(manifest.stops, 3)?.alighting).toHaveLength(2);
		expect(manifest.boarded).toBe(1);
		expect(A.head(boardingStop?.boarding ?? [])?.phoneMasked).not.toContain("0000");

		const matrix = await readJson<TSeatMatrix>(
			await api(fillPath(API_PATH.OPERATOR_TRIP_MATRIX, { tripId: trip.tripId })),
		);
		const row = A.find(matrix.rows, (candidate) => candidate.label === "2A");
		expect(A.map(row?.cells ?? [], (cell) => cell.state)).toEqual([
			SEAT_STATE.AVAILABLE,
			SEAT_STATE.SOLD,
			SEAT_STATE.SOLD,
		]);
		expect(A.get(row?.cells ?? [], 1)?.bookingCode).toBe(held.code);
	});

	it("returns conflicts for overlapping legs and allows resale on later legs", async () => {
		const trip = await createTrip();
		await holdOk(trip.tripId, 0, 2, ["1A"]);
		const conflict = await holdSeats(trip.tripId, 1, 3, ["1A", "1B"]);
		expect(conflict.status).toBe(409);
		const body = await readJson<TErrorEnvelope>(conflict);
		expect(body.error).toMatchObject({
			code: ERROR_CODE.SEAT_UNAVAILABLE,
			details: { conflicts: [{ seat: "1A", reason: SEAT_STATE.HELD }] },
		});
		expect(body.error.request_id).toEqual(expect.any(String));
		expect((await holdSeats(trip.tripId, 2, 3, ["1A"])).status).toBe(201);
	});

	it("accepts exactly one of many simultaneous HTTP holds for the same seat", async () => {
		const trip = await createTrip();
		const responses = await Promise.all(A.makeWithIndex(12, () => holdSeats(trip.tripId, 0, 3, ["4C"])));
		const statuses = A.sort(
			A.map(responses, (response) => response.status),
			(left, right) => left - right,
		);
		expect(statuses).toEqual([201, ...A.makeWithIndex(11, () => 409)]);
	});
});
