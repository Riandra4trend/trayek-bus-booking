import { A } from "@mobily/ts-belt";
import { SEAT_STATE, type TMatrixCell, type TSeatMatrix, type TSeatState } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";
import { SEAT_STATE_LABEL } from "../../../../messages/trip/message";

export const matrixCellClass = (state: TSeatState): string =>
	match(state)
		.with(SEAT_STATE.SOLD, () => "matrix-cell-sold")
		.with(SEAT_STATE.HELD, () => "matrix-cell-held")
		.with(SEAT_STATE.BLOCKED, () => "matrix-cell-blocked bg-surface")
		.with(SEAT_STATE.AVAILABLE, SEAT_STATE.YOURS, () => "bg-surface")
		.exhaustive();

export const cellTitle = (label: string, cell: TMatrixCell): string =>
	`${label} ${COMMON_MESSAGE.SEPARATOR} ${SEAT_STATE_LABEL[cell.state]}${
		cell.bookingCode === null ? "" : ` ${COMMON_MESSAGE.SEPARATOR} ${cell.bookingCode}`
	}`;

type TSeatMatrixGridProps = {
	matrix: TSeatMatrix;
	activeLeg: number;
	selected: string | null;
	onSelect: (seat: string) => void;
};

export const SeatMatrixGrid: FC<TSeatMatrixGridProps> = (props): ReactElement => (
	<div className="relative overflow-x-auto">
		<table className="w-full border-separate border-spacing-y-1 text-xs">
			<thead>
				<tr className="text-ink-muted">
					<th scope="col" className="w-14 px-2 py-1 text-left font-semibold">
						{COMMON_MESSAGE.SEAT}
					</th>
					{A.map(props.matrix.legs, (leg) => (
						<th
							key={leg.seq}
							scope="col"
							className={`px-1 py-1 text-center font-semibold ${leg.seq === props.activeLeg ? "text-primary" : ""}`}
						>
							{OPERATOR_MESSAGE.LEG} {leg.seq + 1}
						</th>
					))}
					<th scope="col" className="w-28 px-2 py-1" />
				</tr>
			</thead>
			<tbody>
				{A.map(props.matrix.rows, (row) => (
					<tr key={row.label}>
						<th scope="row" className="px-1 text-left">
							<button
								type="button"
								aria-pressed={props.selected === row.label}
								onClick={() => props.onSelect(row.label)}
								className={`w-full rounded-[6px] px-1.5 py-1 text-left font-bold ${
									props.selected === row.label
										? "bg-cta-soft text-ink ring-2 ring-cta"
										: "text-ink hover:bg-sand"
								}`}
							>
								{row.label}
							</button>
						</th>
						{A.mapWithIndex(row.cells, (leg, cell) => (
							<td key={leg} className="px-0.5">
								<div
									title={cellTitle(row.label, cell)}
									className={`flex h-7 items-center justify-center rounded-[6px] border font-mono text-[10px] font-semibold ${matrixCellClass(cell.state)} ${
										leg === props.activeLeg ? "border-primary" : "border-line"
									}`}
								>
									<span className={cell.bookingCode === null ? "sr-only" : "rounded bg-surface/90 px-1"}>
										{cell.bookingCode ?? SEAT_STATE_LABEL[cell.state]}
									</span>
								</div>
							</td>
						))}
						<td className="px-2">
							{row.resold ? <Badge tone={BADGE_TONE.SUCCESS}>{OPERATOR_MESSAGE.RESOLD}</Badge> : null}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	</div>
);
