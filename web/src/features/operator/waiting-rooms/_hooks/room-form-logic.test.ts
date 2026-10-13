import { ADMISSION_LIMIT, type TWaitingRoomView } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { WAITING_ROOM_MESSAGE } from "../../../../messages/waiting-room/message";
import {
	draftInput,
	draftOf,
	formatShortDuration,
	isDirty,
	parseLimit,
	toggledInput,
} from "./room-form-logic";

const room: TWaitingRoomView = {
	roomId: "rte-jkt-smg_2026-10-17",
	routeId: "rte-jkt-smg",
	routeCode: "JKT-SMG",
	routeName: "Jakarta - Semarang via Pantura",
	serviceDate: "2026-10-17",
	configured: true,
	enabled: true,
	ratePerMinute: 30,
	burst: 10,
	stats: { waiting: 0, admitted: 0, tokens: 10, clearInSeconds: 0 },
};

describe("waiting room settings form", () => {
	it("accepts whole numbers inside the allowed range only", () => {
		expect(parseLimit("30", 1, 600)).toBe(30);
		expect(parseLimit(" 600 ", 1, 600)).toBe(600);
		expect(parseLimit("0", 1, 600)).toBeNull();
		expect(parseLimit("2.5", 1, 600)).toBeNull();
		expect(parseLimit("", 1, 600)).toBeNull();
		expect(parseLimit("601", 1, ADMISSION_LIMIT.MAX_RATE_PER_MINUTE)).toBeNull();
	});

	it("builds the request from a valid draft and refuses an invalid one", () => {
		expect(draftInput({ ratePerMinute: "45", burst: "12" }, true)).toEqual({
			enabled: true,
			ratePerMinute: 45,
			burst: 12,
		});
		expect(draftInput({ ratePerMinute: "45", burst: "999" }, true)).toBeNull();
	});

	it("tracks unsaved changes against the server values", () => {
		expect(isDirty(draftOf(room), room)).toBe(false);
		expect(isDirty({ ratePerMinute: "31", burst: "10" }, room)).toBe(true);
	});

	it("toggles the room while keeping the saved numbers when the draft is invalid", () => {
		expect(toggledInput({ ratePerMinute: "abc", burst: "10" }, room)).toEqual({
			enabled: false,
			ratePerMinute: 30,
			burst: 10,
		});
	});

	it("formats the time to clear the queue in seconds or minutes", () => {
		expect(formatShortDuration(45)).toBe(`45 ${WAITING_ROOM_MESSAGE.SECONDS_SHORT}`);
		expect(formatShortDuration(125)).toBe(`3 ${WAITING_ROOM_MESSAGE.MINUTES_SHORT}`);
	});
});
