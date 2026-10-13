import { A } from "@mobily/ts-belt";

const HEX_RADIX = 16;
const HEX_PAD = 2;
const HEX_PATTERN = /^(?:[0-9a-f]{2})+$/i;

export const utf8 = (text: string): Uint8Array<ArrayBuffer> => new Uint8Array(new TextEncoder().encode(text));

export const fromUtf8 = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

export const toHex = (bytes: Uint8Array): string =>
	A.join(
		A.map(Array.from(bytes), (byte) => byte.toString(HEX_RADIX).padStart(HEX_PAD, "0")),
		"",
	);

export const fromHex = (hex: string): Uint8Array<ArrayBuffer> | null =>
	HEX_PATTERN.test(hex)
		? Uint8Array.from(
				A.makeWithIndex(hex.length / HEX_PAD, (index) =>
					Number.parseInt(hex.slice(index * HEX_PAD, index * HEX_PAD + HEX_PAD), HEX_RADIX),
				),
			)
		: null;

export const toBase64Url = (bytes: Uint8Array): string =>
	btoa(
		A.join(
			A.map(Array.from(bytes), (byte) => String.fromCharCode(byte)),
			"",
		),
	)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");

export const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> | null => {
	try {
		const padded = text
			.replace(/-/g, "+")
			.replace(/_/g, "/")
			.padEnd(Math.ceil(text.length / 4) * 4, "=");
		const binary = atob(padded);
		return Uint8Array.from(A.makeWithIndex(binary.length, (index) => binary.charCodeAt(index)));
	} catch {
		return null;
	}
};

export const sha256Hex = async (text: string): Promise<string> =>
	toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(text))));
