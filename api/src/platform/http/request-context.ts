import { HEADER } from "@trayek/contracts";
import type { MiddlewareHandler } from "hono";
import { LOG_EVENT } from "../../shared/log-events";
import { readConfig } from "../config";
import { createLogger } from "../logger";
import { CONTEXT_KEY, type THonoEnv } from "./types";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const resolveRequestId = (incoming: string | undefined): string =>
	incoming !== undefined && REQUEST_ID_PATTERN.test(incoming) ? incoming : crypto.randomUUID();

export const requestContext = (): MiddlewareHandler<THonoEnv> => async (c, next) => {
	const requestId = resolveRequestId(c.req.header(HEADER.REQUEST_ID));
	const config = readConfig(c.env);
	const logger = createLogger({
		environment: config.environment,
		minLevel: config.logLevel,
		base: { request_id: requestId },
	});
	c.set(CONTEXT_KEY.REQUEST_ID, requestId);
	c.set(CONTEXT_KEY.CONFIG, config);
	c.set(CONTEXT_KEY.LOGGER, logger);
	const startedAt = Date.now();
	await next();
	c.res.headers.set(HEADER.REQUEST_ID, requestId);
	logger.info(LOG_EVENT.HTTP_REQUEST, {
		method: c.req.method,
		path: c.req.path,
		status: c.res.status,
		duration_ms: Date.now() - startedAt,
	});
};
