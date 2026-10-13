import { describe, expect, it } from "vitest";
import { fromBase64Url, fromUtf8, toBase64Url, utf8 } from "../../src/platform/encoding";
import {
	signTicket,
	TICKET_TOKEN_VERSION,
	TOKEN_FAILURE,
	verifyTicket,
} from "../../src/tickets/ticket-token";

const keyPair = async (): Promise<CryptoKeyPair> =>
	(await crypto.subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"])) as CryptoKeyPair;

const claims = {
	v: TICKET_TOKEN_VERSION,
	tid: "tkt_ABCDEFGH",
	trp: "trip-0001",
	seat: "3B",
	f: 1,
	t: 3,
	exp: 2_000_000_000,
} as const;

const NOW = 1_900_000_000;

describe("ticket tokens", () => {
	it("round-trips the claims with a valid Ed25519 signature", async () => {
		const keys = await keyPair();
		const token = await signTicket(keys.privateKey, claims);
		expect(await verifyTicket(keys.publicKey, token, NOW)).toEqual({ ok: true, claims });
	});

	it("rejects a token whose seat was edited after signing", async () => {
		const keys = await keyPair();
		const [prefix, payload, signature] = (await signTicket(keys.privateKey, claims)).split(".");
		const decoded = fromUtf8(fromBase64Url(payload ?? "") ?? new Uint8Array());
		const edited = toBase64Url(utf8(decoded.replace("3B", "4B")));
		const result = await verifyTicket(keys.publicKey, [prefix, edited, signature].join("."), NOW);
		expect(result).toEqual({ ok: false, failure: TOKEN_FAILURE.SIGNATURE });
	});

	it("rejects a token signed by another key", async () => {
		const signer = await keyPair();
		const verifier = await keyPair();
		const token = await signTicket(signer.privateKey, claims);
		expect(await verifyTicket(verifier.publicKey, token, NOW)).toEqual({
			ok: false,
			failure: TOKEN_FAILURE.SIGNATURE,
		});
	});

	it("rejects expired and malformed tokens", async () => {
		const keys = await keyPair();
		const token = await signTicket(keys.privateKey, claims);
		expect(await verifyTicket(keys.publicKey, token, claims.exp + 1)).toEqual({
			ok: false,
			failure: TOKEN_FAILURE.EXPIRED,
		});
		expect(await verifyTicket(keys.publicKey, "not-a-ticket", NOW)).toEqual({
			ok: false,
			failure: TOKEN_FAILURE.MALFORMED,
		});
		expect(await verifyTicket(keys.publicKey, `${token}.extra`, NOW)).toEqual({
			ok: false,
			failure: TOKEN_FAILURE.MALFORMED,
		});
	});
});
