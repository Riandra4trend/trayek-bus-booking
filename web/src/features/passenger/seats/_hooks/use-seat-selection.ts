import { A, D } from "@mobily/ts-belt";
import { SEAT_STATE, type TSeatMap, type TSeatState } from "@trayek/contracts";
import { useMemo, useState } from "react";
import { displayState } from "../../../../lib/seat-style";

export type TSeatSelection = {
	selected: readonly string[];
	states: Readonly<Record<string, TSeatState>>;
	toggle: (label: string) => void;
	clear: () => void;
	isFull: boolean;
};

export const serverStates = (map: TSeatMap | undefined): Record<string, TSeatState> =>
	D.fromPairs(A.map(map?.seats ?? [], (seat) => [seat.label, seat.state] as const));

export const toggleSeat = (selected: readonly string[], label: string, max: number): readonly string[] => {
	if (A.includes(selected, label)) {
		return A.reject(selected, (seat) => seat === label);
	}
	return A.length(selected) >= max ? [...A.drop(selected, 1), label] : [...selected, label];
};

export const useSeatSelection = (map: TSeatMap | undefined, max: number): TSeatSelection => {
	const [picked, setPicked] = useState<readonly string[]>([]);
	const base = useMemo(() => serverStates(map), [map]);
	const selected = A.filter(picked, (label) => base[label] === SEAT_STATE.AVAILABLE);
	const states = useMemo(
		() =>
			D.fromPairs(
				A.map(
					D.toPairs(base),
					([label, state]) => [label, displayState(state, A.includes(selected, label))] as const,
				),
			),
		[base, selected],
	);
	return {
		selected,
		states,
		toggle: (label) => setPicked((current) => toggleSeat(current, label, max)),
		clear: () => setPicked([]),
		isFull: A.length(selected) === max,
	};
};
