import { A } from "@mobily/ts-belt";
import type { TLegLoad } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { freeSeatsOn, hasBlockedSeats } from "../../../../lib/leg-load";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";

type TLegTabsProps = {
	legs: readonly TLegLoad[];
	active: number;
	onChange: (leg: number) => void;
};

export const LegTabs: FC<TLegTabsProps> = (props): ReactElement => (
	<div
		role="tablist"
		aria-label={OPERATOR_MESSAGE.LEG}
		className="relative flex gap-2 overflow-x-auto pb-1 xl:grid xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] xl:overflow-visible"
	>
		{A.map(props.legs, (leg) => {
			const active = leg.seq === props.active;
			return (
				<button
					key={leg.seq}
					type="button"
					role="tab"
					aria-selected={active}
					title={`${leg.fromName} ${COMMON_MESSAGE.ARROW} ${leg.toName}`}
					onClick={() => props.onChange(leg.seq)}
					className={`flex min-w-40 shrink-0 flex-col items-start gap-0.5 rounded-field border px-3 py-2 text-left xl:min-w-0 ${
						active
							? "border-primary bg-primary text-cream"
							: "border-line bg-surface text-ink hover:border-primary-line"
					}`}
				>
					<span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
						{OPERATOR_MESSAGE.LEG} {leg.seq + 1}
					</span>
					<span className="text-sm font-bold">
						{leg.fromCity} {COMMON_MESSAGE.ARROW} {leg.toCity}
					</span>
					<span className="tabular flex flex-wrap gap-x-1 text-xs opacity-80">
						<span>
							{leg.sold} {OPERATOR_MESSAGE.SOLD} {COMMON_MESSAGE.SEPARATOR} {leg.held} {OPERATOR_MESSAGE.HELD}
						</span>
						<span>
							{COMMON_MESSAGE.SEPARATOR} {freeSeatsOn(leg)} {OPERATOR_MESSAGE.FREE}
							{hasBlockedSeats(leg)
								? ` ${COMMON_MESSAGE.SEPARATOR} ${leg.blocked} ${OPERATOR_MESSAGE.BLOCKED}`
								: null}
						</span>
					</span>
				</button>
			);
		})}
	</div>
);
