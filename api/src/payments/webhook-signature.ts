import { A } from "@mobily/ts-belt";
import { fromHex, toHex, utf8 } from "../platform/encoding";

export const SIGNATURE_SCHEME = "v1";
const SCHEME_SEPARATOR = "=";
const SIGNATURE_LIST_SEPARATOR = ",";
const HMAC_ALGORITHM = { name: "HMAC", hash: "SHA-256" } as const;

export const VERIFY_RESULT = {
	VALID: "valid",
	MISSING: "missing",
	STALE: "stale",
	MISMATCH: "mismatch",
} as const;
export type TVerifyResult = (typeof VERIFY_RESULT)[keyof typeof VERIFY_RESULT];

export type TVerifyInput = {
	secret: string;
	timestampHeader: string | undefined;
	signatureHeader: string | undefined;
	rawBody: string;
	nowSeconds: number;
	toleranceSeconds: number;
};

const importKey = (secret: string): Promise<CryptoKey> =>
	crypto.subtle.importKey("raw", utf8(secret), HMAC_ALGORITHM, false, ["sign", "verify"]);

const signedContent = (timestamp: number, rawBody: string): Uint8Array<ArrayBuffer> =>
	utf8(`${timestamp}.${rawBody}`);

export const signWebhook = async (secret: string, timestamp: number, rawBody: string): Promise<string> => {
	const signature = await crypto.subtle.sign(
		"HMAC",
		await importKey(secret),
		signedContent(timestamp, rawBody),
	);
	return `${SIGNATURE_SCHEME}${SCHEME_SEPARATOR}${toHex(new Uint8Array(signature))}`;
};

const candidateSignatures = (header: string): readonly Uint8Array<ArrayBuffer>[] =>
	A.filterMap(header.split(SIGNATURE_LIST_SEPARATOR), (entry) => {
		const [scheme, value] = entry.trim().split(SCHEME_SEPARATOR);
		return scheme === SIGNATURE_SCHEME && value !== undefined ? (fromHex(value) ?? undefined) : undefined;
	});

export const verifyWebhook = async (input: TVerifyInput): Promise<TVerifyResult> => {
	const timestamp = Number.parseInt(input.timestampHeader ?? "", 10);
	if (!Number.isFinite(timestamp) || input.signatureHeader === undefined) {
		return VERIFY_RESULT.MISSING;
	}
	if (Math.abs(input.nowSeconds - timestamp) > input.toleranceSeconds) {
		return VERIFY_RESULT.STALE;
	}
	const key = await importKey(input.secret);
	const content = signedContent(timestamp, input.rawBody);
	const checks = await Promise.all(
		A.map(candidateSignatures(input.signatureHeader), (signature) =>
			crypto.subtle.verify("HMAC", key, signature, content),
		),
	);
	return A.some(checks, (valid) => valid) ? VERIFY_RESULT.VALID : VERIFY_RESULT.MISMATCH;
};
