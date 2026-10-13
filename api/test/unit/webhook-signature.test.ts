import { describe, expect, it } from "vitest";
import {
	signWebhook,
	type TVerifyInput,
	VERIFY_RESULT,
	verifyWebhook,
} from "../../src/payments/webhook-signature";

const SECRET = "test-secret-with-enough-length";
const BODY = JSON.stringify({ id: "evt_1", type: "payment.paid" });
const NOW = 1_800_000_000;

const verify = async (overrides: Partial<TVerifyInput>): Promise<string> =>
	verifyWebhook({
		secret: SECRET,
		timestampHeader: String(NOW),
		signatureHeader: await signWebhook(SECRET, NOW, BODY),
		rawBody: BODY,
		nowSeconds: NOW,
		toleranceSeconds: 300,
		...overrides,
	});

describe("webhook signatures", () => {
	it("accepts a correctly signed body inside the tolerance window", async () => {
		expect(await verify({})).toBe(VERIFY_RESULT.VALID);
		expect(await verify({ nowSeconds: NOW + 299 })).toBe(VERIFY_RESULT.VALID);
	});

	it("rejects a body changed after signing", async () => {
		expect(await verify({ rawBody: BODY.replace("paid", "failed") })).toBe(VERIFY_RESULT.MISMATCH);
	});

	it("rejects a signature made with another secret", async () => {
		const forged = await signWebhook("another-secret-of-similar-size", NOW, BODY);
		expect(await verify({ signatureHeader: forged })).toBe(VERIFY_RESULT.MISMATCH);
	});

	it("rejects replays outside the timestamp tolerance", async () => {
		expect(await verify({ nowSeconds: NOW + 301 })).toBe(VERIFY_RESULT.STALE);
		expect(await verify({ nowSeconds: NOW - 301 })).toBe(VERIFY_RESULT.STALE);
	});

	it("binds the timestamp into the signature", async () => {
		expect(await verify({ timestampHeader: String(NOW + 10), nowSeconds: NOW + 10 })).toBe(
			VERIFY_RESULT.MISMATCH,
		);
	});

	it("accepts any matching signature during secret rotation", async () => {
		const current = await signWebhook(SECRET, NOW, BODY);
		const old = await signWebhook("retired-secret-value-for-rotation", NOW, BODY);
		expect(await verify({ signatureHeader: `${old}, ${current}` })).toBe(VERIFY_RESULT.VALID);
	});

	it("treats missing or malformed headers as missing or mismatched", async () => {
		expect(await verify({ signatureHeader: undefined })).toBe(VERIFY_RESULT.MISSING);
		expect(await verify({ timestampHeader: "soon" })).toBe(VERIFY_RESULT.MISSING);
		expect(await verify({ signatureHeader: "v1=zz" })).toBe(VERIFY_RESULT.MISMATCH);
	});
});
