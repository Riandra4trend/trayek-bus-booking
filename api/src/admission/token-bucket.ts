import { MINUTE_MS } from "../platform/time";

export type TBucketRate = {
	ratePerMinute: number;
	burst: number;
};

export type TBucket = {
	tokens: number;
	refilledAt: number;
};

export const fullBucket = (rate: TBucketRate, now: number): TBucket => ({
	tokens: rate.burst,
	refilledAt: now,
});

export const refill = (bucket: TBucket, rate: TBucketRate, now: number): TBucket => {
	const elapsed = Math.max(0, now - bucket.refilledAt);
	return {
		tokens: Math.min(rate.burst, bucket.tokens + (elapsed * rate.ratePerMinute) / MINUTE_MS),
		refilledAt: Math.max(now, bucket.refilledAt),
	};
};

export const wholeTokens = (bucket: TBucket): number => Math.floor(bucket.tokens);

export const spend = (bucket: TBucket, count: number): TBucket => ({
	tokens: bucket.tokens - count,
	refilledAt: bucket.refilledAt,
});

export const msUntilToken = (bucket: TBucket, rate: TBucketRate, nth: number): number =>
	nth <= bucket.tokens ? 0 : Math.ceil(((nth - bucket.tokens) * MINUTE_MS) / rate.ratePerMinute);
