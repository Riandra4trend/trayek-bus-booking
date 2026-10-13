import { A } from "@mobily/ts-belt";
import type { TSeatMatrix } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { Card } from "../../../../components/card";
import { ICON, Icon } from "../../../../components/icon";
import { SeatLegend } from "../../../../components/seat-legend";
import { SeatMap } from "../../../../components/seat-map";
import { SEAT_MAP_MODE } from "../../../../lib/seat-style";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import { useSeatInspector } from "../_hooks/use-seat-inspector";
import { legCodes, legStates, type TTripView } from "../_hooks/use-trip-operations";
import { LegTabs } from "./leg-tabs";
import { SeatInspector } from "./seat-inspector";
import { SeatMatrixGrid } from "./seat-matrix-grid";

type TSeatsPanelProps = {
	matrix: TSeatMatrix;
	view: TTripView;
};

const SeatPickHint: FC = (): ReactElement => (
	<Card className="flex items-center gap-3 border-dashed p-4">
		<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-field bg-primary-soft text-primary">
			<Icon name={ICON.BUS} />
		</span>
		<div>
			<p className="text-sm font-bold text-ink">{OPERATOR_MESSAGE.SEAT_PICK_TITLE}</p>
			<p className="text-xs text-ink-muted">{OPERATOR_MESSAGE.SEAT_PICK_HINT}</p>
		</div>
	</Card>
);

export const SeatsPanel: FC<TSeatsPanelProps> = (props): ReactElement => {
	const leg = A.get(props.matrix.legs, props.view.leg) ?? A.head(props.matrix.legs);
	const legIndex = leg?.seq ?? 0;
	const inspector = useSeatInspector(props.view, props.matrix);
	return (
		<div className="flex flex-col gap-4">
			<LegTabs legs={props.matrix.legs} active={legIndex} onChange={props.view.setLeg} />
			<div className="grid grid-cols-1 gap-4 xl:grid-cols-[22rem_minmax(0,1fr)]">
				<Card className="flex flex-col gap-4 p-4">
					<h2 className="text-sm font-bold text-ink">
						{OPERATOR_MESSAGE.LEG_MAP_TITLE} {legIndex + 1}
						{leg === undefined || leg === null
							? null
							: `: ${leg.fromName} ${COMMON_MESSAGE.ARROW} ${leg.toName}`}
					</h2>
					<SeatMap
						layout={props.matrix.trip.layout}
						states={legStates(props.matrix, legIndex)}
						details={legCodes(props.matrix, legIndex)}
						segment={null}
						mode={SEAT_MAP_MODE.INSPECT}
						focused={props.view.seat}
						onToggle={inspector.select}
					/>
					<SeatLegend />
				</Card>
				<div className="flex min-w-0 flex-col gap-4">
					{inspector.row === null ? (
						<SeatPickHint />
					) : (
						<SeatInspector
							row={inspector.row}
							legs={props.matrix.legs}
							pending={inspector.pending}
							error={inspector.error}
							onBlockedChange={inspector.setBlocked}
							onClose={inspector.close}
						/>
					)}
					<Card className="flex min-w-0 flex-col gap-3 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 className="text-sm font-bold text-ink">{OPERATOR_MESSAGE.MATRIX_TITLE}</h2>
							<Badge tone={BADGE_TONE.SUCCESS}>
								{props.matrix.resoldSeats} {OPERATOR_MESSAGE.RESOLD_SEATS}
							</Badge>
						</div>
						<p className="text-xs text-ink-muted">{OPERATOR_MESSAGE.MATRIX_HINT}</p>
						<SeatMatrixGrid
							matrix={props.matrix}
							activeLeg={legIndex}
							selected={props.view.seat}
							onSelect={inspector.select}
						/>
					</Card>
				</div>
			</div>
		</div>
	);
};
