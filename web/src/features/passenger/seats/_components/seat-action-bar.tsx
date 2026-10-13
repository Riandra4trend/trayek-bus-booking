import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../../../components/button";
import { ICON, Icon } from "../../../../components/icon";
import { InlineError } from "../../../../components/inline-error";
import { formatRupiah } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { TRIP_MESSAGE } from "../../../../messages/trip/message";

type TSeatActionBarProps = {
	selected: readonly string[];
	max: number;
	fare: number;
	pending: boolean;
	error: unknown;
	onHold: () => void;
};

export const SeatActionBar: FC<TSeatActionBarProps> = (props): ReactElement => {
	const count = A.length(props.selected);
	return (
		<div className="sticky bottom-0 z-20 -mx-4 mt-2 border-t border-line bg-surface/97 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-bar backdrop-blur">
			<div className="mx-auto flex max-w-3xl flex-col gap-2">
				{props.error === null ? null : <InlineError error={props.error} />}
				<div className="flex items-center justify-between gap-3">
					<div className="min-w-0">
						<p className="text-xs text-ink-muted">
							{count === 0
								? `${TRIP_MESSAGE.SELECT_UP_TO} ${props.max} ${COMMON_MESSAGE.SEATS_UNIT}`
								: `${TRIP_MESSAGE.SELECTED}: ${A.join(props.selected, COMMON_MESSAGE.LIST_SEPARATOR)}`}
						</p>
						<p className="tabular text-lg font-extrabold text-ink">{formatRupiah(props.fare * count)}</p>
					</div>
					<Button
						variant={BUTTON_VARIANT.CTA}
						size={BUTTON_SIZE.LG}
						disabled={count === 0 || props.pending}
						onClick={props.onHold}
					>
						<Icon name={ICON.LOCK} className="h-5 w-5" />
						{props.pending ? TRIP_MESSAGE.HOLDING : TRIP_MESSAGE.HOLD}
					</Button>
				</div>
				<p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
					<Icon name={ICON.CLOCK} className="h-3.5 w-3.5" />
					{TRIP_MESSAGE.HOLD_NOTE}
				</p>
			</div>
		</div>
	);
};
