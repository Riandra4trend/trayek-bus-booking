import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createLogger, LOG_LEVEL, type TLogLevel } from "../../src/platform/logger";
import { REDACTED, redactFields } from "../../src/platform/redact";
import { LOG_EVENT } from "../../src/shared/log-events";
import { APP_VERSION } from "../../src/version";

type TCapturedLine = { level: TLogLevel; line: Record<string, unknown> };

type TCapture = {
	lines: TCapturedLine[];
	sink: (level: TLogLevel, line: string) => void;
};

const capture = (): TCapture => {
	const lines: TCapturedLine[] = [];
	return {
		lines,
		sink: (level, line) => lines.push({ level, line: JSON.parse(line) as Record<string, unknown> }),
	};
};

describe("structured logger", () => {
	it("writes one JSON object per event with service, version and request id", () => {
		const output = capture();
		const logger = createLogger({
			environment: "test",
			minLevel: LOG_LEVEL.INFO,
			base: { request_id: "req-12345678" },
			sink: output.sink,
		});
		logger.info(LOG_EVENT.HOLD_CREATED, { trip_id: "trip-1", seat_count: 2 });
		expect(output.lines).toHaveLength(1);
		expect(A.head(output.lines)?.line).toMatchObject({
			level: LOG_LEVEL.INFO,
			service: "trayek-api",
			version: APP_VERSION,
			env: "test",
			msg: LOG_EVENT.HOLD_CREATED,
			request_id: "req-12345678",
			trip_id: "trip-1",
			seat_count: 2,
		});
	});

	it("drops events below the configured level", () => {
		const output = capture();
		const logger = createLogger({ environment: "test", minLevel: LOG_LEVEL.WARN, sink: output.sink });
		logger.info(LOG_EVENT.HOLD_CREATED);
		logger.error(LOG_EVENT.UNHANDLED_ERROR);
		expect(A.map(output.lines, (entry) => entry.level)).toEqual([LOG_LEVEL.ERROR]);
	});

	it("carries child fields into every line", () => {
		const output = capture();
		const logger = createLogger({ environment: "test", minLevel: LOG_LEVEL.DEBUG, sink: output.sink }).child({
			trip_id: "trip-9",
		});
		logger.debug(LOG_EVENT.HOLD_RELEASED, { booking_code: "ABCD2345" });
		expect(A.head(output.lines)?.line).toMatchObject({ trip_id: "trip-9", booking_code: "ABCD2345" });
	});
});

describe("redactFields", () => {
	it("removes secrets and personal data by key", () => {
		expect(
			redactFields({
				token: "abc",
				contact_phone: "+6281200001234",
				passenger_name: "Sari",
				webhook_secret: "x",
				seat_count: 2,
			}),
		).toEqual({
			token: REDACTED,
			contact_phone: REDACTED,
			passenger_name: REDACTED,
			webhook_secret: REDACTED,
			seat_count: 2,
		});
	});

	it("masks phone numbers and e-mail addresses inside free text and nested values", () => {
		expect(
			redactFields({
				note: "call +62 812 0000 1234 or rina@example.com",
				nested: { detail: "rina@example.com" },
			}),
		).toEqual({
			note: `call ${REDACTED} or ${REDACTED}`,
			nested: { detail: REDACTED },
		});
	});

	it("serializes errors without throwing", () => {
		const fields = redactFields({ error: new Error("failed for rina@example.com") });
		expect(fields.error).toMatchObject({ name: "Error", message: `failed for ${REDACTED}` });
	});
});
