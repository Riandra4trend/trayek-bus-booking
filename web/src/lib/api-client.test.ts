import { ERROR_CODE, HEADER } from "@trayek/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "./api-client";
import { CLIENT_ERROR_CODE, EApiError } from "./api-error";
import { errorMessage } from "./error-copy";

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const respond = (status: number, body: unknown, headers: Record<string, string> = {}): void => {
	vi.spyOn(console, "info").mockImplementation(() => undefined);
	vi.spyOn(console, "warn").mockImplementation(() => undefined);
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => new Response(body === null ? "" : JSON.stringify(body), { status, headers })),
	);
};

describe("apiRequest", () => {
	it("returns parsed JSON on success and sends a request id", async () => {
		respond(200, { ok: true });
		await expect(apiRequest<{ ok: boolean }>("/api/health")).resolves.toEqual({ ok: true });
		const init = vi.mocked(fetch).mock.calls[0]?.[1] as RequestInit;
		expect((init.headers as Record<string, string>)[HEADER.REQUEST_ID]).toMatch(/[0-9a-f-]{36}/);
	});

	it("turns the error envelope into a typed error with the server request id", async () => {
		respond(409, {
			error: {
				code: ERROR_CODE.SEAT_UNAVAILABLE,
				message: "x",
				details: { conflicts: [] },
				request_id: "req-1",
			},
		});
		const error = await apiRequest("/api/trips/t/holds").catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(EApiError);
		expect(error).toMatchObject({ code: ERROR_CODE.SEAT_UNAVAILABLE, status: 409, requestId: "req-1" });
		expect(errorMessage(error)).toContain("baru saja diambil");
	});

	it("reports an unreachable server for a 5xx without an envelope", async () => {
		respond(502, null, { [HEADER.REQUEST_ID]: "edge-7" });
		await expect(apiRequest("/api/search")).rejects.toMatchObject({
			code: CLIENT_ERROR_CODE.SERVER_UNREACHABLE,
			requestId: "edge-7",
		});
	});

	it("reports a network failure without throwing raw errors at the UI", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => undefined);
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
		);
		await expect(apiRequest("/api/cities")).rejects.toMatchObject({
			code: CLIENT_ERROR_CODE.NETWORK,
			status: 0,
		});
	});
});
