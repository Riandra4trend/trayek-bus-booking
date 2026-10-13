import { ERROR_COPY, ERROR_UI } from "../messages/errors/message";
import { isApiError } from "./api-error";

export const errorMessage = (error: unknown): string =>
	isApiError(error) ? (ERROR_COPY[error.code] ?? ERROR_UI.UNKNOWN) : ERROR_UI.UNKNOWN;

export const errorReference = (error: unknown): string | null => (isApiError(error) ? error.requestId : null);
