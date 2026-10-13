import { A, D } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";

export const LOG_EVENT = {
	API_ERROR: "web.api_error",
	API_NETWORK_ERROR: "web.api_network_error",
	RENDER_ERROR: "web.render_error",
	STORAGE_UNAVAILABLE: "web.storage_unavailable",
} as const;
export type TWebLogEvent = (typeof LOG_EVENT)[keyof typeof LOG_EVENT];

const SENSITIVE_KEY = /(token|phone|email|name|passenger)/i;
const REDACTED = "[redacted]";
const SERVICE = "trayek-web";

type TFields = Record<string, unknown>;

const redact = (fields: TFields): TFields =>
	D.fromPairs(
		A.map(D.toPairs(fields), ([key, value]) => [
			key,
			match(value)
				.when(
					() => SENSITIVE_KEY.test(key),
					() => REDACTED,
				)
				.with(P.instanceOf(Error), (error) => error.message)
				.otherwise((other) => other),
		]),
	);

const LEVEL = {
	INFO: "info",
	WARN: "warn",
	ERROR: "error",
} as const;
type TLevel = (typeof LEVEL)[keyof typeof LEVEL];

const line = (level: TLevel, event: TWebLogEvent, fields: TFields): string =>
	JSON.stringify({
		ts: new Date().toISOString(),
		level,
		service: SERVICE,
		version: __APP_VERSION__,
		msg: event,
		...redact(fields),
	});

export const logger = {
	info: (event: TWebLogEvent, fields: TFields = {}): void => console.info(line(LEVEL.INFO, event, fields)),
	warn: (event: TWebLogEvent, fields: TFields = {}): void => console.warn(line(LEVEL.WARN, event, fields)),
	error: (event: TWebLogEvent, fields: TFields = {}): void => console.error(line(LEVEL.ERROR, event, fields)),
};
