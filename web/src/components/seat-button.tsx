import type { TSeatState } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { isClickable, isPressed, seatAriaLabel, seatClass, type TSeatMapMode } from "../lib/seat-style";
import { SEAT_STATE_SHORT } from "../messages/trip/message";

type TSeatButtonProps = {
	label: string;
	state: TSeatState;
	segment: string | null;
	mode: TSeatMapMode;
	focused: boolean;
	detail?: string | null;
	onToggle?: (label: string) => void;
};

export const SeatButton: FC<TSeatButtonProps> = (props): ReactElement => {
	const clickable = isClickable(props.mode, props.state);
	const glyph = SEAT_STATE_SHORT[props.state];
	return (
		<button
			type="button"
			className={`${seatClass(props.state)} ${clickable ? "cursor-pointer" : "cursor-default"} ${
				props.focused ? "seat-focused" : ""
			}`}
			aria-label={seatAriaLabel(props.label, props.state, props.segment)}
			aria-pressed={isPressed(props.mode, props.state, props.focused)}
			aria-disabled={!clickable}
			title={props.detail ?? undefined}
			data-seat={props.label}
			data-state={props.state}
			onClick={() => {
				if (clickable) {
					props.onToggle?.(props.label);
				}
			}}
		>
			<span className="seat-label">{props.label}</span>
			{glyph.length > 0 ? (
				<span aria-hidden="true" className="mt-0.5 text-[10px] font-extrabold leading-none">
					{glyph}
				</span>
			) : null}
		</button>
	);
};
