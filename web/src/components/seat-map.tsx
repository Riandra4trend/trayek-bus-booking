import { A } from "@mobily/ts-belt";
import { SEAT_CELL_KIND, SEAT_STATE, type TSeatLayout, type TSeatState } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import type { TSeatMapMode } from "../lib/seat-style";
import { TRIP_MESSAGE } from "../messages/trip/message";
import { ICON, Icon } from "./icon";
import { SeatButton } from "./seat-button";

type TSeatMapProps = {
	layout: TSeatLayout;
	states: Readonly<Record<string, TSeatState>>;
	segment: string | null;
	mode: TSeatMapMode;
	focused?: string | null;
	details?: Readonly<Record<string, string | null>>;
	onToggle?: (label: string) => void;
};

export const SeatMap: FC<TSeatMapProps> = (props): ReactElement => (
	<fieldset className="mx-auto w-fit min-w-0 rounded-[28px] border-2 border-primary-line bg-surface px-4 pb-5 pt-3 shadow-card">
		<legend className="sr-only">{TRIP_MESSAGE.SEAT_MAP_LABEL}</legend>
		<div className="mb-3 flex items-center justify-between border-b border-dashed border-line pb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
			<span className="flex items-center gap-1">
				<span className="inline-block h-4 w-1.5 rounded-full bg-primary-line" />
				{TRIP_MESSAGE.DOOR}
			</span>
			<span>{TRIP_MESSAGE.FRONT}</span>
			<span className="flex items-center gap-1">
				{TRIP_MESSAGE.DRIVER}
				<Icon name={ICON.WHEEL} className="h-5 w-5 text-primary" />
			</span>
		</div>
		<div className="flex flex-col gap-[var(--seat-gap)]">
			{A.map(props.layout.rows, (row) => (
				<div key={row.row} className="flex items-center gap-[var(--seat-gap)]">
					{A.mapWithIndex(row.cells, (index, cell) =>
						cell.kind === SEAT_CELL_KIND.AISLE || cell.label === null ? (
							<span
								key={`aisle-${row.row}-${index}`}
								className="w-6 text-center text-[10px] font-semibold text-ink-faint"
							>
								{row.row}
							</span>
						) : (
							<SeatButton
								key={cell.label}
								label={cell.label}
								state={props.states[cell.label] ?? SEAT_STATE.BLOCKED}
								segment={props.segment}
								mode={props.mode}
								focused={props.focused === cell.label}
								detail={props.details?.[cell.label] ?? null}
								onToggle={props.onToggle}
							/>
						),
					)}
				</div>
			))}
		</div>
	</fieldset>
);
