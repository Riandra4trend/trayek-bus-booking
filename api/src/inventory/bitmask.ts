import { A } from "@mobily/ts-belt";

export const MAX_LEGS = 30;
export const EMPTY_MASK = 0;

export const isValidSegment = (fromSeq: number, toSeq: number, legCount: number): boolean =>
	Number.isInteger(fromSeq) &&
	Number.isInteger(toSeq) &&
	Number.isInteger(legCount) &&
	legCount >= 1 &&
	legCount <= MAX_LEGS &&
	fromSeq >= 0 &&
	fromSeq < toSeq &&
	toSeq <= legCount;

export const segmentMask = (fromSeq: number, toSeq: number): number =>
	(((1 << (toSeq - fromSeq)) - 1) << fromSeq) >>> 0;

export const fullMask = (legCount: number): number => segmentMask(0, legCount);

export const legMask = (legIndex: number): number => (1 << legIndex) >>> 0;

export const overlaps = (left: number, right: number): boolean => (left & right) !== 0;

export const unionOf = (masks: readonly number[]): number =>
	A.reduce(masks, EMPTY_MASK, (combined, mask) => (combined | mask) >>> 0);

export const hasLeg = (mask: number, legIndex: number): boolean => overlaps(mask, legMask(legIndex));

export const legsOf = (mask: number, legCount: number): readonly number[] =>
	A.filter(
		A.makeWithIndex(legCount, (index) => index),
		(index) => hasLeg(mask, index),
	);

export const legCountOf = (mask: number, legCount: number): number => A.length(legsOf(mask, legCount));
