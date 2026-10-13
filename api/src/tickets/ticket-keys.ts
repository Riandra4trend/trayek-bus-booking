import { ERROR_CODE } from "@trayek/contracts";
import { z } from "zod";
import { requireSecret } from "../platform/config";
import { appError } from "../platform/errors";
import { ED25519 } from "./ticket-token";

const jwkSchema = z.object({
	kty: z.literal("OKP"),
	crv: z.literal("Ed25519"),
	x: z.string().min(16),
	d: z.string().min(16),
});

export type TPublicJwk = {
	kty: "OKP";
	crv: "Ed25519";
	x: string;
};

export type TTicketKeys = {
	privateKey: CryptoKey;
	publicKey: CryptoKey;
	publicJwk: TPublicJwk;
};

const KEY_CACHE = new Map<string, Promise<TTicketKeys>>();

const parseJwk = (serialized: string): z.infer<typeof jwkSchema> => {
	try {
		return jwkSchema.parse(JSON.parse(serialized));
	} catch {
		throw appError(ERROR_CODE.SERVICE_MISCONFIGURED);
	}
};

const importKeys = async (serialized: string): Promise<TTicketKeys> => {
	const jwk = parseJwk(serialized);
	const publicJwk: TPublicJwk = { kty: jwk.kty, crv: jwk.crv, x: jwk.x };
	const [privateKey, publicKey] = await Promise.all([
		crypto.subtle.importKey("jwk", jwk, ED25519, false, ["sign"]),
		crypto.subtle.importKey("jwk", publicJwk, ED25519, true, ["verify"]),
	]);
	return { privateKey, publicKey, publicJwk };
};

export const ticketKeys = (serialized: string | undefined): Promise<TTicketKeys> => {
	const secret = requireSecret(serialized);
	const cached = KEY_CACHE.get(secret);
	if (cached !== undefined) {
		return cached;
	}
	const loading = importKeys(secret);
	KEY_CACHE.set(secret, loading);
	loading.catch(() => KEY_CACHE.delete(secret));
	return loading;
};
