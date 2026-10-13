import { ERROR_CODE, HEADER, type TErrorCode, type TErrorEnvelope } from "@trayek/contracts";
import type { ErrorHandler, NotFoundHandler } from "hono";
import { ERROR_MESSAGE } from "../../messages/errors/message";
import { LOG_EVENT } from "../../shared/log-events";
import { readConfig } from "../config";
import { isAppError } from "../errors";
import { createLogger, type TLogger } from "../logger";
import { resolveRequestId } from "./request-context";
import { CONTEXT_KEY, type TAppContext, type THonoEnv } from "./types";

const SERVER_ERROR_FLOOR = 500;

export const errorEnvelope = (
	code: TErrorCode,
	message: string,
	details: unknown,
	requestId: string,
): TErrorEnvelope => ({ error: { code, message, details, request_id: requestId } });

const contextRequestId = (c: TAppContext): string =>
	c.get(CONTEXT_KEY.REQUEST_ID) ?? resolveRequestId(c.req.header(HEADER.REQUEST_ID));

const contextLogger = (c: TAppContext): TLogger => {
	const existing = c.get(CONTEXT_KEY.LOGGER);
	if (existing !== undefined) {
		return existing;
	}
	const config = readConfig(c.env);
	return createLogger({ environment: config.environment, minLevel: config.logLevel });
};

export const handleError: ErrorHandler<THonoEnv> = (error, c) => {
	const requestId = contextRequestId(c);
	const logger = contextLogger(c);
	c.header(HEADER.REQUEST_ID, requestId);
	if (isAppError(error)) {
		const logFn = error.status >= SERVER_ERROR_FLOOR ? logger.error : logger.info;
		logFn(LOG_EVENT.EXPECTED_ERROR, { code: error.code, status: error.status });
		return c.json(errorEnvelope(error.code, error.message, error.details, requestId), error.status);
	}
	logger.error(LOG_EVENT.UNHANDLED_ERROR, { error });
	return c.json(
		errorEnvelope(ERROR_CODE.INTERNAL_ERROR, ERROR_MESSAGE[ERROR_CODE.INTERNAL_ERROR], null, requestId),
		500,
	);
};

export const handleNotFound: NotFoundHandler<THonoEnv> = (c) =>
	c.json(
		errorEnvelope(ERROR_CODE.NOT_FOUND, ERROR_MESSAGE[ERROR_CODE.NOT_FOUND], null, contextRequestId(c)),
		404,
	);
