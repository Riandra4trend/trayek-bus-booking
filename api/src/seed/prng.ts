import { A } from "@mobily/ts-belt";

export type TRandom = {
	next: () => number;
	int: (min: number, max: number) => number;
	pick: <T>(items: readonly T[]) => T;
	weighted: <T>(items: readonly (readonly [T, number])[]) => T;
	chance: (probability: number) => boolean;
};

const UINT32 = 4294967296;
const MULBERRY_INCREMENT = 0x6d2b79f5;

export const createRandom = (seed: number): TRandom => {
	const state = { value: seed >>> 0 };
	const next = (): number => {
		state.value = (state.value + MULBERRY_INCREMENT) >>> 0;
		let mixed = state.value;
		mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
		mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
		return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
	};
	const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
	const pick = <T>(items: readonly T[]): T => A.getUnsafe(items, int(0, A.length(items) - 1));
	const weighted = <T>(items: readonly (readonly [T, number])[]): T => {
		const totalWeight = A.reduce(items, 0, (sum, [, weight]) => sum + weight);
		const target = next() * totalWeight;
		const chosen = A.reduce(items, { acc: 0, value: null as T | null }, (state, [value, weight]) =>
			state.value !== null || state.acc + weight < target
				? { acc: state.acc + weight, value: state.value }
				: { acc: state.acc + weight, value },
		);
		return chosen.value ?? A.getUnsafe(items, A.length(items) - 1)[0];
	};
	return { next, int, pick, weighted, chance: (probability) => next() < probability };
};
