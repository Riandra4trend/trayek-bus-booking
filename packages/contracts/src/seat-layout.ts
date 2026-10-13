import { A, D } from "@mobily/ts-belt";
import { type TVehicleClass, VEHICLE_CLASS } from "./keys";

export const LAYOUT_CODE = {
	EXECUTIVE_32: "EXEC-2-2-32",
	SUITE_21: "SUITE-2-1-21",
	SHUTTLE_12: "SHUTTLE-1-2-12",
} as const;
export type TLayoutCode = (typeof LAYOUT_CODE)[keyof typeof LAYOUT_CODE];

export const SEAT_CELL_KIND = {
	SEAT: "seat",
	AISLE: "aisle",
} as const;
export type TSeatCellKind = (typeof SEAT_CELL_KIND)[keyof typeof SEAT_CELL_KIND];

const AISLE = null;

type TLayoutSpec = {
	vehicleClass: TVehicleClass;
	columns: readonly (string | null)[];
	rows: number;
};

const LAYOUT_SPEC: Record<TLayoutCode, TLayoutSpec> = {
	[LAYOUT_CODE.EXECUTIVE_32]: {
		vehicleClass: VEHICLE_CLASS.EXECUTIVE,
		columns: ["A", "B", AISLE, "C", "D"],
		rows: 8,
	},
	[LAYOUT_CODE.SUITE_21]: {
		vehicleClass: VEHICLE_CLASS.SUITE,
		columns: ["A", "B", AISLE, "C"],
		rows: 7,
	},
	[LAYOUT_CODE.SHUTTLE_12]: {
		vehicleClass: VEHICLE_CLASS.SHUTTLE,
		columns: ["A", AISLE, "B", "C"],
		rows: 4,
	},
};

export type TSeatCell = {
	kind: TSeatCellKind;
	label: string | null;
};

export type TSeatRow = {
	row: number;
	cells: readonly TSeatCell[];
};

export type TSeatLayout = {
	code: TLayoutCode;
	vehicleClass: TVehicleClass;
	rows: readonly TSeatRow[];
};

const toCell = (row: number, column: string | null): TSeatCell =>
	column === AISLE
		? { kind: SEAT_CELL_KIND.AISLE, label: null }
		: { kind: SEAT_CELL_KIND.SEAT, label: `${row}${column}` };

export const isLayoutCode = (value: string): value is TLayoutCode =>
	A.includes(D.values(LAYOUT_CODE) as readonly string[], value);

export const layoutGrid = (code: TLayoutCode): TSeatLayout => {
	const spec = LAYOUT_SPEC[code];
	return {
		code,
		vehicleClass: spec.vehicleClass,
		rows: A.makeWithIndex(spec.rows, (index: number): TSeatRow => {
			const row = index + 1;
			return { row, cells: A.map(spec.columns, (column) => toCell(row, column)) };
		}),
	};
};

export const seatLabels = (code: TLayoutCode): readonly string[] =>
	A.filterMap(
		A.flat(A.map(layoutGrid(code).rows, (row) => row.cells)),
		(cell: TSeatCell): string | undefined => cell.label ?? undefined,
	);

export const seatRowOf = (label: string): number => Number.parseInt(label, 10);
