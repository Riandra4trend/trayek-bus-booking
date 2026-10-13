import { describe, expect, it } from "vitest";
import {
	ADMISSION_PASS_VERSION,
	PASS_FAILURE,
	signAdmissionPass,
	type TAdmissionClaims,
	verifyAdmissionPass,
} from "../../src/admission/admission-pass";

const SECRET = "admission-secret-for-unit-tests-only";
const ROOM = "rte-jkt-smg_2026-10-17";
const NOW_SECONDS = 1_792_000_000;

const claims = (overrides: Partial<TAdmissionClaims> = {}): TAdmissionClaims => ({
	v: ADMISSION_PASS_VERSION,
	room: ROOM,
	tid: "adm_TESTTICKET01",
	exp: NOW_SECONDS + 900,
	...overrides,
});

describe("admission pass", () => {
	it("verifies a pass it signed for the same room", async () => {
		const pass = await signAdmissionPass(SECRET, claims());
		expect(pass.startsWith("ADM1.")).toBe(true);
		expect(await verifyAdmissionPass(SECRET, pass, ROOM, NOW_SECONDS)).toEqual({
			ok: true,
			claims: claims(),
		});
	});

	it("rejects a missing or malformed pass", async () => {
		expect(await verifyAdmissionPass(SECRET, undefined, ROOM, NOW_SECONDS)).toEqual({
			ok: false,
			failure: PASS_FAILURE.MISSING,
		});
		expect(await verifyAdmissionPass(SECRET, "ADM1.only-two", ROOM, NOW_SECONDS)).toEqual({
			ok: false,
			failure: PASS_FAILURE.MALFORMED,
		});
	});

	it("rejects a pass whose claims were edited", async () => {
		const pass = await signAdmissionPass(SECRET, claims());
		const [prefix, , signature] = pass.split(".");
		const forged = btoa(JSON.stringify(claims({ exp: NOW_SECONDS + 99_999 })))
			.replace(/\+/g, "-")
			.replace(/\//g, "_")
			.replace(/=+$/, "");
		expect(await verifyAdmissionPass(SECRET, `${prefix}.${forged}.${signature}`, ROOM, NOW_SECONDS)).toEqual({
			ok: false,
			failure: PASS_FAILURE.SIGNATURE,
		});
	});

	it("rejects a pass signed with another secret", async () => {
		const pass = await signAdmissionPass("a-different-secret-entirely-123", claims());
		expect(await verifyAdmissionPass(SECRET, pass, ROOM, NOW_SECONDS)).toEqual({
			ok: false,
			failure: PASS_FAILURE.SIGNATURE,
		});
	});

	it("rejects an expired pass and a pass for another room", async () => {
		const expired = await signAdmissionPass(SECRET, claims({ exp: NOW_SECONDS - 1 }));
		expect(await verifyAdmissionPass(SECRET, expired, ROOM, NOW_SECONDS)).toEqual({
			ok: false,
			failure: PASS_FAILURE.EXPIRED,
		});
		const otherRoom = await signAdmissionPass(SECRET, claims({ room: "rte-bdg-yog_2026-10-17" }));
		expect(await verifyAdmissionPass(SECRET, otherRoom, ROOM, NOW_SECONDS)).toEqual({
			ok: false,
			failure: PASS_FAILURE.WRONG_ROOM,
		});
	});
});
