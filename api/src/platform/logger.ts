import { A, D } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TLogEvent } from "../shared/log-events";
import { APP_VERSION, SERVICE_NAME } from "../version";
import { redactFields } from "./redact";

export const LOG_LEVEL = {
	DEBUG: "debug",
	INFO: "info",
	WARN: "warn",
	ERROR: "error",
} as const;
export type TLogLevel = (typeof LOG_LEVEL)[keyof typeof LOG_LEVEL];

const LEVEL_RANK: Record<TLogLevel, number> = {
	[LOG_LEVEL.DEBUG]: 10,
	[LOG_LEVEL.INFO]: 20,
	[LOG_LEVEL.WARN]: 30,
	[LOG_LEVEL.ERROR]: 40,
};

export type TLogFields = Record<string, unknown>;
export type TLogFn = (event: TLogEvent, fields?: TLogFields) => void;
export type TLogSink = (level: TLogLevel, line: string) => void;

export type TLogger = {
	debug: TLogFn;
	info: TLogFn;
	warn: TLogFn;
	error: TLogFn;
	child: (fields: TLogFields) => TLogger;
};

export const isLogLevel = (value: string): value is TLogLevel =>
	A.includes(D.values(LOG_LEVEL) as readonly string[], value);

const consoleSink: TLogSink = (level, line) =>
	match(level)
		.with(LOG_LEVEL.ERROR, () => console.error(line))
		.with(LOG_LEVEL.WARN, () => console.warn(line))
		.with(LOG_LEVEL.DEBUG, LOG_LEVEL.INFO, () => console.log(line))
		.exhaustive();

export type TLoggerOptions = {
	environment: string;
	minLevel: TLogLevel;
	base?: TLogFields;
	sink?: TLogSink;
};

export const createLogger = (options: TLoggerOptions): TLogger => {
	const sink = options.sink ?? consoleSink;
	const base = options.base ?? {};
	const emit =
		(level: TLogLevel): TLogFn =>
		(event, fields = {}) => {
			if (LEVEL_RANK[level] < LEVEL_RANK[options.minLevel]) {
				return;
			}
			const line = {
				ts: new Date().toISOString(),
				level,
				service: SERVICE_NAME,
				version: APP_VERSION,
				env: options.environment,
				msg: event,
				...redactFields(D.merge(base, fields)),
			};
			sink(level, JSON.stringify(line));
		};
	return {
		debug: emit(LOG_LEVEL.DEBUG),
		info: emit(LOG_LEVEL.INFO),
		warn: emit(LOG_LEVEL.WARN),
		error: emit(LOG_LEVEL.ERROR),
		child: (fields) => createLogger({ ...options, base: D.merge(base, fields) }),
	};
};
