import type { TErrorCode } from "@trayek/contracts";

export const CLIENT_ERROR_CODE = {
	NETWORK: "network_error",
	SERVER_UNREACHABLE: "server_unreachable",
} as const;
export type TClientErrorCode = TErrorCode | (typeof CLIENT_ERROR_CODE)[keyof typeof CLIENT_ERROR_CODE];

export class EApiError extends Error {
	readonly code: TClientErrorCode;
	readonly status: number;
	readonly requestId: string | null;
	readonly details: unknown;

	constructor(code: TClientErrorCode, status: number, requestId: string | null, details: unknown) {
		super(code);
		this.name = "EApiError";
		this.code = code;
		this.status = status;
		this.requestId = requestId;
		this.details = details;
	}
}

export const isApiError = (value: unknown): value is EApiError => value instanceof EApiError;
