import { SEAT_STATE, type TSeatMap } from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { displayState, isSelectable, seatAriaLabel } from "../../../../lib/seat-style";
import { serverStates, toggleSeat } from "./use-seat-selection";

describe("seat selection", () => {
	it("adds, removes and caps the selection at the passenger count", () => {
		expect(toggleSeat([], "1A", 2)).toEqual(["1A"]);
		expect(toggleSeat(["1A"], "1A", 2)).toEqual([]);
		expect(toggleSeat(["1A", "1B"], "2A", 2)).toEqual(["1B", "2A"]);
	});

	it("maps the server seat list to a lookup", () => {
		const map = {
			seats: [
				{ label: "1A", state: SEAT_STATE.SOLD },
				{ label: "1B", state: SEAT_STATE.AVAILABLE },
			],
		} as unknown as TSeatMap;
		expect(serverStates(map)).toEqual({ "1A": SEAT_STATE.SOLD, "1B": SEAT_STATE.AVAILABLE });
		expect(serverStates(undefined)).toEqual({});
	});

	it("never lets a sold, held or blocked seat be shown as yours", () => {
		expect(displayState(SEAT_STATE.AVAILABLE, true)).toBe(SEAT_STATE.YOURS);
		expect(displayState(SEAT_STATE.SOLD, true)).toBe(SEAT_STATE.SOLD);
		expect(displayState(SEAT_STATE.HELD, true)).toBe(SEAT_STATE.HELD);
		expect(isSelectable(SEAT_STATE.BLOCKED)).toBe(false);
	});

	it("names each seat with its state and segment for screen readers", () => {
		expect(seatAriaLabel("3B", SEAT_STATE.SOLD, "Cirebon → Semarang")).toBe(
			"Kursi 3B, Terjual, untuk Cirebon → Semarang",
		);
		expect(seatAriaLabel("3B", SEAT_STATE.HELD, null)).toBe("Kursi 3B, Ditahan penumpang lain");
	});
});
