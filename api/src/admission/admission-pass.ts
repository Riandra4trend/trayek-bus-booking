import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { z } from "zod";
import { fromBase64Url, fromUtf8, toBase64Url, utf8 } from "../platform/encoding";

export const ADMISSION_PASS_VERSION = 1;
const PASS_PREFIX = "ADM1";
const PASS_SEPARATOR = ".";
const HMAC_ALGORITHM = { name: "HMAC", hash: "SHA-256" } as const;

const claimsSchema = z.object({
	v: z.literal(ADMISSION_PASS_VERSION),
	room: z.string().min(3),
	tid: z.string().min(4),
	exp: z.number().int().positive(),
});
export type TAdmissionClaims = z.infer<typeof claimsSchema>;

export const PASS_FAILURE = {
	MISSING: "missing",
	MALFORMED: "malformed",
	SIGNATURE: "signature",
	EXPIRED: "expired",
	WRONG_ROOM: "wrong_room",
} as const;
export type TPassFailure = (typeof PASS_FAILURE)[keyof typeof PASS_FAILURE];

export type TPassVerification = { ok: true; claims: TAdmissionClaims } | { ok: false; failure: TPassFailure };

const importKey = (secret: string): Promise<CryptoKey> =>
	crypto.subtle.importKey("raw", utf8(secret), HMAC_ALGORITHM, false, ["sign", "verify"]);

const signingInput = (payload: string): Uint8Array<ArrayBuffer> =>
	utf8(`${PASS_PREFIX}${PASS_SEPARATOR}${payload}`);

const decodeClaims = (payload: string): TAdmissionClaims | null => {
	const bytes = fromBase64Url(payload);
	if (bytes === null) {
		return null;
	}
	try {
		const parsed = claimsSchema.safeParse(JSON.parse(fromUtf8(bytes)));
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
};

const failed = (failure: TPassFailure): TPassVerification => ({ ok: false, failure });

const checkClaims = (claims: TAdmissionClaims, roomId: string, nowSeconds: number): TPassVerification =>
	match(claims)
		.when(
			(candidate) => candidate.exp < nowSeconds,
			() => failed(PASS_FAILURE.EXPIRED),
		)
		.when(
			(candidate) => candidate.room !== roomId,
			() => failed(PASS_FAILURE.WRONG_ROOM),
		)
		.otherwise((candidate): TPassVerification => ({ ok: true, claims: candidate }));

export const signAdmissionPass = async (secret: string, claims: TAdmissionClaims): Promise<string> => {
	const payload = toBase64Url(utf8(JSON.stringify(claims)));
	const signature = await crypto.subtle.sign(
		HMAC_ALGORITHM.name,
		await importKey(secret),
		signingInput(payload),
	);
	return A.join([PASS_PREFIX, payload, toBase64Url(new Uint8Array(signature))], PASS_SEPARATOR);
};

export const verifyAdmissionPass = async (
	secret: string,
	token: string | undefined,
	roomId: string,
	nowSeconds: number,
): Promise<TPassVerification> => {
	const trimmed = token?.trim() ?? "";
	if (trimmed.length === 0) {
		return failed(PASS_FAILURE.MISSING);
	}
	const [prefix, payload, signature, ...rest] = trimmed.split(PASS_SEPARATOR);
	const signatureBytes = signature === undefined ? null : fromBase64Url(signature);
	if (prefix !== PASS_PREFIX || payload === undefined || signatureBytes === null || A.isNotEmpty(rest)) {
		return failed(PASS_FAILURE.MALFORMED);
	}
	const key = await importKey(secret);
	const valid = await crypto.subtle.verify(HMAC_ALGORITHM.name, key, signatureBytes, signingInput(payload));
	if (!valid) {
		return failed(PASS_FAILURE.SIGNATURE);
	}
	const claims = decodeClaims(payload);
	return claims === null ? failed(PASS_FAILURE.MALFORMED) : checkClaims(claims, roomId, nowSeconds);
};
