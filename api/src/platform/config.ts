import { ERROR_CODE } from "@trayek/contracts";
import type { TEnv } from "../env";
import { appError } from "./errors";
import { isLogLevel, LOG_LEVEL, type TLogLevel } from "./logger";

export const CONFIG_DEFAULT = {
	ENVIRONMENT: "development",
	HOLD_TTL_SECONDS: 600,
	PAYMENT_MARGIN_SECONDS: 60,
	WEBHOOK_TOLERANCE_SECONDS: 300,
	ADMISSION_PASS_TTL_SECONDS: 900,
	TRUE: "true",
} as const;

export type TConfig = {
	environment: string;
	demoMode: boolean;
	logLevel: TLogLevel;
	holdTtlMs: number;
	paymentMarginMs: number;
	webhookToleranceSec: number;
	admissionPassTtlMs: number;
};

const positiveInt = (raw: string | undefined, fallback: number): number => {
	const parsed = Number.parseInt(raw ?? "", 10);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const SECOND_MS = 1000;

export const readConfig = (env: TEnv): TConfig => ({
	environment: env.ENVIRONMENT ?? CONFIG_DEFAULT.ENVIRONMENT,
	demoMode: env.DEMO_MODE === CONFIG_DEFAULT.TRUE,
	logLevel: isLogLevel(env.LOG_LEVEL ?? "") ? (env.LOG_LEVEL as TLogLevel) : LOG_LEVEL.INFO,
	holdTtlMs: positiveInt(env.HOLD_TTL_SECONDS, CONFIG_DEFAULT.HOLD_TTL_SECONDS) * SECOND_MS,
	paymentMarginMs: positiveInt(env.PAYMENT_MARGIN_SECONDS, CONFIG_DEFAULT.PAYMENT_MARGIN_SECONDS) * SECOND_MS,
	webhookToleranceSec: positiveInt(env.WEBHOOK_TOLERANCE_SECONDS, CONFIG_DEFAULT.WEBHOOK_TOLERANCE_SECONDS),
	admissionPassTtlMs:
		positiveInt(env.ADMISSION_PASS_TTL_SECONDS, CONFIG_DEFAULT.ADMISSION_PASS_TTL_SECONDS) * SECOND_MS,
});

export const requireSecret = (value: string | undefined): string => {
	if (value === undefined || value.length < 16) {
		throw appError(ERROR_CODE.SERVICE_MISCONFIGURED);
	}
	return value;
};
