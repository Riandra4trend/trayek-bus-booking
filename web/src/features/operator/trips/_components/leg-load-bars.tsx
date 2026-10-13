import { A } from "@mobily/ts-belt";
import type { TLegLoad } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { freeSeatsOn } from "../../../../lib/leg-load";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";

const percent = (value: number, capacity: number): number =>
	capacity === 0 ? 0 : Math.round((value / capacity) * 100);

export const legSummary = (leg: TLegLoad): string =>
	`${OPERATOR_MESSAGE.LEG} ${leg.seq + 1}: ${leg.fromName} ${COMMON_MESSAGE.ARROW} ${leg.toName}, ${leg.sold} ${OPERATOR_MESSAGE.SOLD}, ${leg.held} ${OPERATOR_MESSAGE.HELD}, ${freeSeatsOn(leg)} ${OPERATOR_MESSAGE.FREE}, ${leg.blocked} ${OPERATOR_MESSAGE.BLOCKED}`;

type TLegLoadBarsProps = {
	legs: readonly TLegLoad[];
};

export const LegLoadBars: FC<TLegLoadBarsProps> = (props): ReactElement => (
	<ul className="flex h-9 items-end gap-1" aria-label={OPERATOR_MESSAGE.COL_LEGS}>
		{A.map(props.legs, (leg) => (
			<li
				key={leg.seq}
				title={legSummary(leg)}
				className="flex h-full w-4 flex-col-reverse overflow-hidden rounded-[4px] bg-sand"
			>
				<span className="sr-only">{legSummary(leg)}</span>
				<span className="block w-full bg-primary" style={{ height: `${percent(leg.sold, leg.capacity)}%` }} />
				<span
					className="matrix-cell-held block w-full"
					style={{ height: `${percent(leg.held, leg.capacity)}%` }}
				/>
			</li>
		))}
	</ul>
);
