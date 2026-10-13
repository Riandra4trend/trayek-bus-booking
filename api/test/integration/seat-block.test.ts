import { A } from "@mobily/ts-belt";
import {
	API_PATH,
	ERROR_CODE,
	fillPath,
	SEAT_STATE,
	type TErrorEnvelope,
	type TSeatBlockResult,
	type TSeatMap,
	type TSeatMatrix,
} from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { api, HTTP_METHOD, holdOk, holdSeats, readJson, sendJson } from "../helpers/api";
import { createTrip } from "../helpers/fixtures";

const setBlocked = (tripId: string, seat: string, blocked: boolean): Promise<Response> =>
	sendJson(HTTP_METHOD.PUT, fillPath(API_PATH.OPERATOR_TRIP_SEAT, { tripId, seat }), { blocked });

const seatState = async (tripId: string, seat: string): Promise<string | undefined> => {
	const map = await readJson<TSeatMap>(await api(`${fillPath(API_PATH.TRIP_SEATS, { tripId })}?from=0&to=3`));
	return A.find(map.seats, (entry) => entry.label === seat)?.state;
};

describe("operator seat blocking", () => {
	it("takes a free seat off sale on every leg and puts it back", async () => {
		const trip = await createTrip();
		const blocked = await setBlocked(trip.tripId, "2A", true);
		expect(blocked.status).toBe(200);
		expect(await readJson<TSeatBlockResult>(blocked)).toEqual({
			tripId: trip.tripId,
			seat: "2A",
			blocked: true,
		});
		expect(await seatState(trip.tripId, "2A")).toBe(SEAT_STATE.BLOCKED);

		const refused = await holdSeats(trip.tripId, 2, 3, ["2A"]);
		expect(refused.status).toBe(409);
		expect((await readJson<TErrorEnvelope>(refused)).error.details).toEqual({
			conflicts: [{ seat: "2A", reason: SEAT_STATE.BLOCKED }],
		});

		const matrix = await readJson<TSeatMatrix>(
			await api(fillPath(API_PATH.OPERATOR_TRIP_MATRIX, { tripId: trip.tripId })),
		);
		expect(A.map(matrix.legs, (leg) => leg.blocked)).toEqual([1, 1, 1]);

		expect((await setBlocked(trip.tripId, "2A", false)).status).toBe(200);
		expect((await holdSeats(trip.tripId, 2, 3, ["2A"])).status).toBe(201);
	});

	it("refuses to block a seat with a booking and names that booking", async () => {
		const trip = await createTrip();
		const held = await holdOk(trip.tripId, 1, 2, ["3B"]);
		const refused = await setBlocked(trip.tripId, "3B", true);
		expect(refused.status).toBe(409);
		expect((await readJson<TErrorEnvelope>(refused)).error).toMatchObject({
			code: ERROR_CODE.SEAT_OCCUPIED,
			details: { seat: "3B", bookings: [held.code] },
		});
	});

	it("rejects seats that do not exist and labels that are not seats", async () => {
		const trip = await createTrip();
		const unknown = await setBlocked(trip.tripId, "12D", true);
		expect(unknown.status).toBe(422);
		expect((await readJson<TErrorEnvelope>(unknown)).error.code).toBe(ERROR_CODE.UNKNOWN_SEAT);
		const malformed = await setBlocked(trip.tripId, "ZZ", true);
		expect((await readJson<TErrorEnvelope>(malformed)).error.code).toBe(ERROR_CODE.VALIDATION_ERROR);
	});

	it("never lets a concurrent hold and block on the same seat both succeed", async () => {
		const trip = await createTrip();
		const seats = ["1A", "1B", "1C", "2B", "2C", "3A", "3C", "4A", "4B", "4C"];
		const outcomes = await Promise.all(
			A.map(seats, async (seat) => {
				const [hold, block] = await Promise.all([
					holdSeats(trip.tripId, 0, 3, [seat]),
					setBlocked(trip.tripId, seat, true),
				]);
				return { hold: hold.status, block: block.status };
			}),
		);
		A.forEach(outcomes, (outcome) => {
			expect([outcome.hold === 201, outcome.block === 200]).toContain(true);
			expect(outcome.hold === 201 && outcome.block === 200).toBe(false);
		});
	});
});
