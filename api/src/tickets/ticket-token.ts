import { A } from "@mobily/ts-belt";
import { z } from "zod";
import { fromBase64Url, fromUtf8, toBase64Url, utf8 } from "../platform/encoding";

export const TICKET_TOKEN_VERSION = 1;
const TOKEN_PREFIX = "TRY1";
const TOKEN_SEPARATOR = ".";
export const ED25519 = { name: "Ed25519" } as const;

const claimsSchema = z.object({
	v: z.literal(TICKET_TOKEN_VERSION),
	tid: z.string().min(4),
	trp: z.string().min(4),
	seat: z.string().min(2),
	f: z.number().int().min(0),
	t: z.number().int().min(1),
	exp: z.number().int().positive(),
});
export type TTicketClaims = z.infer<typeof claimsSchema>;

export const TOKEN_FAILURE = {
	MALFORMED: "malformed",
	SIGNATURE: "signature",
	EXPIRED: "expired",
} as const;
export type TTokenFailure = (typeof TOKEN_FAILURE)[keyof typeof TOKEN_FAILURE];

export type TTokenVerification = { ok: true; claims: TTicketClaims } | { ok: false; failure: TTokenFailure };

const decodeClaims = (encoded: string): TTicketClaims | null => {
	const bytes = fromBase64Url(encoded);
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

export const signTicket = async (privateKey: CryptoKey, claims: TTicketClaims): Promise<string> => {
	const payload = toBase64Url(utf8(JSON.stringify(claims)));
	const signature = await crypto.subtle.sign(
		ED25519,
		privateKey,
		utf8(`${TOKEN_PREFIX}${TOKEN_SEPARATOR}${payload}`),
	);
	return A.join([TOKEN_PREFIX, payload, toBase64Url(new Uint8Array(signature))], TOKEN_SEPARATOR);
};

export const verifyTicket = async (
	publicKey: CryptoKey,
	token: string,
	nowSeconds: number,
): Promise<TTokenVerification> => {
	const [prefix, payload, signature, ...rest] = token.trim().split(TOKEN_SEPARATOR);
	const signatureBytes = signature === undefined ? null : fromBase64Url(signature);
	if (prefix !== TOKEN_PREFIX || payload === undefined || signatureBytes === null || rest.length > 0) {
		return { ok: false, failure: TOKEN_FAILURE.MALFORMED };
	}
	const valid = await crypto.subtle.verify(
		ED25519,
		publicKey,
		signatureBytes,
		utf8(`${TOKEN_PREFIX}${TOKEN_SEPARATOR}${payload}`),
	);
	if (!valid) {
		return { ok: false, failure: TOKEN_FAILURE.SIGNATURE };
	}
	const claims = decodeClaims(payload);
	if (claims === null) {
		return { ok: false, failure: TOKEN_FAILURE.MALFORMED };
	}
	return claims.exp < nowSeconds ? { ok: false, failure: TOKEN_FAILURE.EXPIRED } : { ok: true, claims };
};
