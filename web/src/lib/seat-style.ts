import { A } from "@mobily/ts-belt";
import { SEAT_STATE, type TSeatState } from "@trayek/contracts";
import { match } from "ts-pattern";
import { SEAT_STATE_LABEL, TRIP_MESSAGE } from "../messages/trip/message";

export const SEAT_MAP_MODE = {
	SELECT: "select",
	INSPECT: "inspect",
	VIEW: "view",
} as const;
export type TSeatMapMode = (typeof SEAT_MAP_MODE)[keyof typeof SEAT_MAP_MODE];

export const seatClass = (state: TSeatState): string =>
	match(state)
		.with(SEAT_STATE.AVAILABLE, () => "seat seat-available")
		.with(SEAT_STATE.YOURS, () => "seat seat-yours")
		.with(SEAT_STATE.HELD, () => "seat seat-held")
		.with(SEAT_STATE.SOLD, () => "seat seat-sold")
		.with(SEAT_STATE.BLOCKED, () => "seat seat-blocked")
		.exhaustive();

export const isSelectable = (state: TSeatState): boolean =>
	state === SEAT_STATE.AVAILABLE || state === SEAT_STATE.YOURS;

export const isClickable = (mode: TSeatMapMode, state: TSeatState): boolean =>
	match(mode)
		.with(SEAT_MAP_MODE.SELECT, () => isSelectable(state))
		.with(SEAT_MAP_MODE.INSPECT, () => true)
		.with(SEAT_MAP_MODE.VIEW, () => false)
		.exhaustive();

export const isPressed = (mode: TSeatMapMode, state: TSeatState, focused: boolean): boolean | undefined =>
	match(mode)
		.with(SEAT_MAP_MODE.SELECT, () => state === SEAT_STATE.YOURS)
		.with(SEAT_MAP_MODE.INSPECT, () => focused)
		.with(SEAT_MAP_MODE.VIEW, () => undefined)
		.exhaustive();

export const displayState = (serverState: TSeatState, selected: boolean): TSeatState =>
	selected && isSelectable(serverState) ? SEAT_STATE.YOURS : serverState;

const ARIA_SEPARATOR = ", ";

export const seatAriaLabel = (label: string, state: TSeatState, segment: string | null): string =>
	A.join(
		A.filterMap(
			[
				`${TRIP_MESSAGE.SEAT_ARIA} ${label}`,
				SEAT_STATE_LABEL[state],
				segment === null ? null : `${TRIP_MESSAGE.FOR_SEGMENT} ${segment}`,
			],
			(part) => part ?? undefined,
		),
		ARIA_SEPARATOR,
	);
