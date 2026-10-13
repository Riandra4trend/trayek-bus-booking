import { A } from "@mobily/ts-belt";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SEAT_STATE, type TLegLoad, type TMatrixRow, type TSeatState } from "@trayek/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import { SeatInspector } from "./seat-inspector";

afterEach(() => {
	cleanup();
});

const legs: readonly TLegLoad[] = A.makeWithIndex(3, (seq) => ({
	seq,
	fromName: `Terminal ${seq}`,
	toName: `Terminal ${seq + 1}`,
	fromCity: `Kota ${seq}`,
	toCity: `Kota ${seq + 1}`,
	sold: 0,
	held: 0,
	blocked: 0,
	capacity: 12,
}));

const row = (states: readonly TSeatState[], code: string | null = null): TMatrixRow => ({
	label: "7A",
	resold: false,
	cells: A.map(states, (state) => ({
		state,
		bookingCode: state === SEAT_STATE.SOLD ? code : null,
	})),
});

const renderInspector = (matrixRow: TMatrixRow, onBlockedChange = vi.fn()): ReturnType<typeof vi.fn> => {
	render(
		<SeatInspector
			row={matrixRow}
			legs={legs}
			pending={false}
			error={null}
			onBlockedChange={onBlockedChange}
			onClose={vi.fn()}
		/>,
	);
	return onBlockedChange;
};

describe("SeatInspector", () => {
	it("offers to block a seat that is free on every leg", () => {
		const onBlockedChange = renderInspector(
			row([SEAT_STATE.AVAILABLE, SEAT_STATE.AVAILABLE, SEAT_STATE.AVAILABLE]),
		);
		fireEvent.click(screen.getByRole("button", { name: OPERATOR_MESSAGE.SEAT_BLOCK }));
		expect(onBlockedChange).toHaveBeenCalledWith(true);
		expect(screen.getByText(OPERATOR_MESSAGE.SEAT_BLOCK_HINT)).toBeTruthy();
	});

	it("explains why a booked seat cannot be blocked and names the booking", () => {
		renderInspector(row([SEAT_STATE.AVAILABLE, SEAT_STATE.SOLD, SEAT_STATE.SOLD], "VAMKMU67"));
		const button = screen.getByRole("button", { name: OPERATOR_MESSAGE.SEAT_BLOCK }) as HTMLButtonElement;
		expect(button.disabled).toBe(true);
		expect(screen.getByText(OPERATOR_MESSAGE.SEAT_OCCUPIED_HINT)).toBeTruthy();
		expect(screen.getAllByText("VAMKMU67")).toHaveLength(2);
	});

	it("lets the operator put a blocked seat back on sale", () => {
		const onBlockedChange = renderInspector(
			row([SEAT_STATE.BLOCKED, SEAT_STATE.BLOCKED, SEAT_STATE.BLOCKED]),
		);
		fireEvent.click(screen.getByRole("button", { name: OPERATOR_MESSAGE.SEAT_UNBLOCK }));
		expect(onBlockedChange).toHaveBeenCalledWith(false);
	});
});
