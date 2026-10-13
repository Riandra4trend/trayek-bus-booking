import { A } from "@mobily/ts-belt";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LAYOUT_CODE, layoutGrid, SEAT_STATE } from "@trayek/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SEAT_MAP_MODE } from "../lib/seat-style";
import { SeatMap } from "./seat-map";

afterEach(() => {
	cleanup();
});

const layout = layoutGrid(LAYOUT_CODE.SHUTTLE_12);
const states = {
	"1A": SEAT_STATE.SOLD,
	"1B": SEAT_STATE.AVAILABLE,
	"1C": SEAT_STATE.HELD,
	"2A": SEAT_STATE.YOURS,
	"2B": SEAT_STATE.BLOCKED,
};

const clickSeats = (labels: readonly string[]): void => {
	A.forEach(labels, (label) => {
		fireEvent.click(screen.getByRole("button", { name: new RegExp(`Kursi ${label}`) }));
	});
};

describe("SeatMap", () => {
	it("labels every seat with its number, state and segment", () => {
		render(
			<SeatMap layout={layout} states={states} segment="Bekasi → Bandung" mode={SEAT_MAP_MODE.SELECT} />,
		);
		expect(screen.getByRole("button", { name: "Kursi 1A, Terjual, untuk Bekasi → Bandung" })).toBeTruthy();
		expect(
			screen.getByRole("button", { name: "Kursi 1C, Ditahan penumpang lain, untuk Bekasi → Bandung" }),
		).toBeTruthy();
		expect(screen.getAllByRole("button")).toHaveLength(12);
	});

	it("only lets riders toggle seats that are free or already theirs", () => {
		const onToggle = vi.fn();
		render(
			<SeatMap
				layout={layout}
				states={states}
				segment={null}
				mode={SEAT_MAP_MODE.SELECT}
				onToggle={onToggle}
			/>,
		);
		clickSeats(["1A", "1C", "2B", "1B", "2A"]);
		expect(onToggle.mock.calls).toEqual([["1B"], ["2A"]]);
	});

	it("lets the operator inspect any seat and marks the inspected one as pressed", () => {
		const onToggle = vi.fn();
		render(
			<SeatMap
				layout={layout}
				states={states}
				segment={null}
				mode={SEAT_MAP_MODE.INSPECT}
				focused="2B"
				onToggle={onToggle}
			/>,
		);
		clickSeats(["1A", "2B"]);
		expect(onToggle.mock.calls).toEqual([["1A"], ["2B"]]);
		expect(screen.getByRole("button", { name: /Kursi 2B/ }).getAttribute("aria-pressed")).toBe("true");
		expect(screen.getByRole("button", { name: /Kursi 1A/ }).getAttribute("aria-pressed")).toBe("false");
	});

	it("pairs every state with a visible glyph so colour is never the only cue", () => {
		render(<SeatMap layout={layout} states={states} segment={null} mode={SEAT_MAP_MODE.VIEW} />);
		expect(screen.getByRole("button", { name: /Kursi 1A/ }).textContent).toContain("×");
		expect(screen.getByRole("button", { name: /Kursi 2A/ }).textContent).toContain("✓");
		expect(screen.getByRole("button", { name: /Kursi 2B/ }).textContent).toContain("#");
	});
});
