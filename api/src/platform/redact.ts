import { A, D, G } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";

export const REDACTED = "[redacted]";

const SENSITIVE_KEY =
	/(secret|token|signature|password|authorization|cookie|jwk|phone|email|contact|passenger_?name|^name$|^passengers$)/i;
const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const PHONE_PATTERN = /(?:\+?62[\s-]?|0)8[\d\s-]{7,13}\d/g;
const MAX_DEPTH = 4;

const maskString = (value: string): string =>
	value.replace(EMAIL_PATTERN, REDACTED).replace(PHONE_PATTERN, REDACTED);

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	G.isObject(value) && !G.isArray(value);

const serializeError = (error: Error): Record<string, unknown> => ({
	name: error.name,
	message: maskString(error.message),
	stack: error.stack ?? null,
});

const redactValue = (key: string, value: unknown, depth: number): unknown =>
	SENSITIVE_KEY.test(key)
		? REDACTED
		: match(value)
				.with(P.string, (text) => maskString(text))
				.with(P.instanceOf(Error), (error) => serializeError(error))
				.with(P.array(), (items) =>
					depth >= MAX_DEPTH ? REDACTED : A.map(items, (item) => redactValue(key, item, depth + 1)),
				)
				.with(P.when(isPlainObject), (record) =>
					depth >= MAX_DEPTH ? REDACTED : redactRecord(record, depth + 1),
				)
				.otherwise((other) => other);

const redactRecord = (record: Record<string, unknown>, depth: number): Record<string, unknown> =>
	D.fromPairs(A.map(D.toPairs(record), ([key, value]) => [key, redactValue(key, value, depth)] as const));

export const redactFields = (fields: Record<string, unknown>): Record<string, unknown> =>
	redactRecord(fields, 0);

export const maskPhone = (phone: string): string =>
	phone.length <= 6 ? REDACTED : `${phone.slice(0, 5)}****${phone.slice(-3)}`;
