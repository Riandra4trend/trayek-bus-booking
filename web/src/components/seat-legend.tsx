import { A, D } from "@mobily/ts-belt";
import { SEAT_STATE, type TSeatState } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { seatClass } from "../lib/seat-style";
import { SEAT_STATE_LABEL, SEAT_STATE_SHORT, TRIP_MESSAGE } from "../messages/trip/message";

const LEGEND_STATES: readonly TSeatState[] = D.values(SEAT_STATE);

type TSeatLegendProps = {
	compact?: boolean;
};

export const SeatLegend: FC<TSeatLegendProps> = (props): ReactElement => (
	<section aria-label={TRIP_MESSAGE.LEGEND_TITLE}>
		<ul className={props.compact === true ? "flex flex-wrap gap-x-3 gap-y-1.5" : "grid grid-cols-2 gap-2"}>
			{A.map(LEGEND_STATES, (state) => (
				<li key={state} className="flex items-center gap-1.5 text-[11px] font-medium text-ink">
					<span aria-hidden="true" className={`${seatClass(state)} !h-6 !w-6 !border-[1.5px] !text-[10px]`}>
						{SEAT_STATE_SHORT[state]}
					</span>
					{SEAT_STATE_LABEL[state]}
				</li>
			))}
		</ul>
	</section>
);
