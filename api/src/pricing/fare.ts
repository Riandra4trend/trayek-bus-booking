import { A } from "@mobily/ts-belt";
import {
	FARE_RULE,
	type TFareQuote,
	type TFareRule,
	type TVehicleClass,
	VEHICLE_CLASS,
} from "@trayek/contracts";

export const CLASS_FACTOR_PERCENT: Record<TVehicleClass, number> = {
	[VEHICLE_CLASS.EXECUTIVE]: 100,
	[VEHICLE_CLASS.SUITE]: 135,
	[VEHICLE_CLASS.SHUTTLE]: 100,
};

type TLoadTier = {
	minLoadPercent: number;
	multiplierPercent: number;
	rule: TFareRule;
};

export const LOAD_TIERS: readonly TLoadTier[] = [
	{ minLoadPercent: 85, multiplierPercent: 120, rule: FARE_RULE.NEAR_FULL },
	{ minLoadPercent: 60, multiplierPercent: 110, rule: FARE_RULE.BUSY },
	{ minLoadPercent: 0, multiplierPercent: 100, rule: FARE_RULE.STANDARD },
];

export const PRICING_LIMIT = {
	WEEKEND_UPLIFT_PERCENT: 5,
	MAX_MULTIPLIER_PERCENT: 125,
	ROUNDING_RUPIAH: 1000,
	PERCENT: 100,
} as const;

export type TFareInput = {
	legFares: readonly number[];
	fromSeq: number;
	toSeq: number;
	vehicleClass: TVehicleClass;
	legLoadPercents: readonly number[];
	weekendUplift: boolean;
};

const roundUpToThousand = (amount: number): number =>
	Math.ceil(amount / PRICING_LIMIT.ROUNDING_RUPIAH) * PRICING_LIMIT.ROUNDING_RUPIAH;

const sum = (values: readonly number[]): number => A.reduce(values, 0, (total, value) => total + value);

export const segmentSlice = <T>(values: readonly T[], fromSeq: number, toSeq: number): readonly T[] =>
	A.slice(values, fromSeq, toSeq - fromSeq);

export const busiestLegPercent = (input: TFareInput): number =>
	A.reduce(segmentSlice(input.legLoadPercents, input.fromSeq, input.toSeq), 0, (peak, load) =>
		Math.max(peak, load),
	);

const tierFor = (loadPercent: number): TLoadTier =>
	A.find(LOAD_TIERS, (tier) => loadPercent >= tier.minLoadPercent) ?? {
		minLoadPercent: 0,
		multiplierPercent: PRICING_LIMIT.PERCENT,
		rule: FARE_RULE.STANDARD,
	};

export const quoteFare = (input: TFareInput): TFareQuote => {
	const legSum = sum(segmentSlice(input.legFares, input.fromSeq, input.toSeq));
	const baseAmount = roundUpToThousand(
		(legSum * CLASS_FACTOR_PERCENT[input.vehicleClass]) / PRICING_LIMIT.PERCENT,
	);
	const loadFactorPercent = busiestLegPercent(input);
	const tier = tierFor(loadFactorPercent);
	const uplift = input.weekendUplift ? PRICING_LIMIT.WEEKEND_UPLIFT_PERCENT : 0;
	const multiplierPercent = Math.min(tier.multiplierPercent + uplift, PRICING_LIMIT.MAX_MULTIPLIER_PERCENT);
	return {
		amount: roundUpToThousand((baseAmount * multiplierPercent) / PRICING_LIMIT.PERCENT),
		baseAmount,
		multiplierPercent,
		loadFactorPercent,
		rule: tier.rule,
		weekendUplift: input.weekendUplift,
	};
};

export const loadPercent = (occupied: number, capacity: number): number =>
	capacity <= 0 ? 0 : Math.round((occupied / capacity) * PRICING_LIMIT.PERCENT);
