import { ERROR_CODE, HEADER, type TErrorEnvelope } from "@trayek/contracts";
import { CLIENT_ERROR_CODE, EApiError, type TClientErrorCode } from "./api-error";
import { LOG_EVENT, logger } from "./logger";

const JSON_TYPE = "application/json";

export const HTTP_METHOD = {
	GET: "GET",
	POST: "POST",
	PUT: "PUT",
	DELETE: "DELETE",
} as const;
export type THttpMethod = (typeof HTTP_METHOD)[keyof typeof HTTP_METHOD];

export type TRequestOptions = {
	method?: THttpMethod;
	body?: unknown;
	headers?: Record<string, string>;
	signal?: AbortSignal;
};

const isEnvelope = (value: unknown): value is TErrorEnvelope =>
	typeof value === "object" && value !== null && "error" in value;

const readBody = async (response: Response): Promise<unknown> => {
	const text = await response.text();
	if (text.length === 0) {
		return null;
	}
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return null;
	}
};

const failure = (response: Response, body: unknown): EApiError => {
	const requestId = response.headers.get(HEADER.REQUEST_ID);
	if (isEnvelope(body)) {
		return new EApiError(body.error.code, response.status, body.error.request_id, body.error.details);
	}
	const code: TClientErrorCode =
		response.status >= 500 ? CLIENT_ERROR_CODE.SERVER_UNREACHABLE : ERROR_CODE.INTERNAL_ERROR;
	return new EApiError(code, response.status, requestId, null);
};

export const apiRequest = async <T>(path: string, options: TRequestOptions = {}): Promise<T> => {
	const requestId = crypto.randomUUID();
	const headers: Record<string, string> = { [HEADER.REQUEST_ID]: requestId, ...options.headers };
	if (options.body !== undefined) {
		headers[HEADER.CONTENT_TYPE] = JSON_TYPE;
	}
	const response = await fetch(path, {
		method: options.method ?? HTTP_METHOD.GET,
		headers,
		body: options.body === undefined ? undefined : JSON.stringify(options.body),
		signal: options.signal,
	}).catch((error: unknown) => {
		logger.warn(LOG_EVENT.API_NETWORK_ERROR, { path, request_id: requestId, error });
		throw new EApiError(CLIENT_ERROR_CODE.NETWORK, 0, requestId, null);
	});
	const body = await readBody(response);
	if (!response.ok) {
		const error = failure(response, body);
		logger.info(LOG_EVENT.API_ERROR, {
			path,
			status: response.status,
			code: error.code,
			request_id: error.requestId,
		});
		throw error;
	}
	return body as T;
};
