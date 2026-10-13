import { A } from "@mobily/ts-belt";
import { SEAT_STATE, type TLegLoad, type TMatrixRow } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../../../components/button";
import { Card } from "../../../../components/card";
import { ICON, Icon } from "../../../../components/icon";
import { InlineError } from "../../../../components/inline-error";
import { seatClass } from "../../../../lib/seat-style";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import { SEAT_STATE_LABEL, SEAT_STATE_SHORT } from "../../../../messages/trip/message";
import { isBlockedRow, isOccupiedRow } from "../_hooks/use-trip-operations";
import { matrixCellClass } from "./seat-matrix-grid";

type TSeatInspectorProps = {
	row: TMatrixRow;
	legs: readonly TLegLoad[];
	pending: boolean;
	error: unknown;
	onBlockedChange: (blocked: boolean) => void;
	onClose: () => void;
};

const hintFor = (blocked: boolean, occupied: boolean): string =>
	match({ blocked, occupied })
		.with({ blocked: true }, () => OPERATOR_MESSAGE.SEAT_BLOCKED_NOTE)
		.with({ occupied: true }, () => OPERATOR_MESSAGE.SEAT_OCCUPIED_HINT)
		.otherwise(() => OPERATOR_MESSAGE.SEAT_BLOCK_HINT);

const actionLabel = (blocked: boolean, pending: boolean): string =>
	match({ blocked, pending })
		.with({ pending: true }, () => OPERATOR_MESSAGE.SAVING)
		.with({ blocked: true }, () => OPERATOR_MESSAGE.SEAT_UNBLOCK)
		.otherwise(() => OPERATOR_MESSAGE.SEAT_BLOCK);

export const SeatInspector: FC<TSeatInspectorProps> = (props): ReactElement => {
	const blocked = isBlockedRow(props.row);
	const occupied = isOccupiedRow(props.row);
	const headState = blocked ? SEAT_STATE.BLOCKED : SEAT_STATE.AVAILABLE;
	return (
		<Card className="flex flex-col gap-3 p-4" aria-label={`${COMMON_MESSAGE.SEAT} ${props.row.label}`}>
			<header className="flex items-start justify-between gap-3">
				<div className="flex items-center gap-3">
					<span aria-hidden="true" className={`${seatClass(headState)} !h-12 !w-12`}>
						<span className="seat-label">{props.row.label}</span>
					</span>
					<div>
						<p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
							{OPERATOR_MESSAGE.SEAT_PICK_TITLE}
						</p>
						<h3 className="text-lg font-extrabold text-ink">
							{OPERATOR_MESSAGE.SEAT_DETAIL} {props.row.label}
						</h3>
					</div>
					{props.row.resold ? <Badge tone={BADGE_TONE.SUCCESS}>{OPERATOR_MESSAGE.RESOLD}</Badge> : null}
				</div>
				<Button
					variant={BUTTON_VARIANT.GHOST}
					size={BUTTON_SIZE.SM}
					onClick={props.onClose}
					aria-label={OPERATOR_MESSAGE.CLOSE}
				>
					<Icon name={ICON.CLOSE} className="h-4 w-4" />
				</Button>
			</header>
			<ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 2xl:grid-cols-5">
				{A.mapWithIndex(props.row.cells, (index, cell) => (
					<li key={index} className="flex flex-col gap-1 rounded-field border border-line px-2.5 py-2">
						<span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
							{OPERATOR_MESSAGE.LEG} {index + 1}
						</span>
						<span className="truncate text-xs text-ink-muted">{A.get(props.legs, index)?.toName ?? ""}</span>
						<span className="flex items-center gap-1.5 text-xs font-bold text-ink">
							<span
								aria-hidden="true"
								className={`flex h-4 w-4 items-center justify-center rounded-[4px] border border-ink text-[9px] ${matrixCellClass(cell.state)}`}
							>
								{SEAT_STATE_SHORT[cell.state]}
							</span>
							{SEAT_STATE_LABEL[cell.state]}
						</span>
						{cell.bookingCode === null ? null : (
							<span className="font-mono text-[11px] font-semibold text-primary">{cell.bookingCode}</span>
						)}
					</li>
				))}
			</ol>
			<footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line pt-3">
				<p className="max-w-md text-xs text-ink-muted">{hintFor(blocked, occupied)}</p>
				<Button
					variant={blocked ? BUTTON_VARIANT.SECONDARY : BUTTON_VARIANT.PRIMARY}
					size={BUTTON_SIZE.SM}
					disabled={props.pending || (occupied && !blocked)}
					onClick={() => props.onBlockedChange(!blocked)}
				>
					<Icon name={ICON.LOCK} className="h-4 w-4" />
					{actionLabel(blocked, props.pending)}
				</Button>
			</footer>
			{props.error === null || props.error === undefined ? null : <InlineError error={props.error} />}
		</Card>
	);
};
