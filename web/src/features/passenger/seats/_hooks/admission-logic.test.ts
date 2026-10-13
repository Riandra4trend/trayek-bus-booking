import { ADMISSION_STATUS, HEADER, type TAdmission } from "@trayek/contracts";
import { afterEach, describe, expect, it } from "vitest";
import { clearAdmission, readAdmission, saveAdmission, usablePass } from "../../../../lib/admission-session";
import { ADMISSION_MESSAGE } from "../../../../messages/admission/message";
import { ADMISSION_PHASE, formatWait, phaseOf, queueProgress, toStored } from "./admission-logic";
import { admissionHeaders } from "./use-hold-seats";

const NOW = 1_800_000_000_000;

const admission = (overrides: Partial<TAdmission>): TAdmission => ({
	status: ADMISSION_STATUS.WAITING,
	roomId: "rte-jkt-smg_2026-10-17",
	ticketId: "adm_TICKET000001",
	position: 40,
	estimatedWaitSeconds: 80,
	pollAfterSeconds: 20,
	pass: null,
	passExpiresAt: null,
	...overrides,
});

afterEach(() => {
	window.sessionStorage.clear();
});

describe("waiting room logic", () => {
	it("maps every server status to a screen phase", () => {
		expect(phaseOf(admission({ status: ADMISSION_STATUS.OPEN }))).toBe(ADMISSION_PHASE.OPEN);
		expect(phaseOf(admission({}))).toBe(ADMISSION_PHASE.WAITING);
		expect(phaseOf(admission({ status: ADMISSION_STATUS.ADMITTED }))).toBe(ADMISSION_PHASE.ADMITTED);
		expect(phaseOf(admission({ status: ADMISSION_STATUS.EXPIRED }))).toBe(ADMISSION_PHASE.CHECKING);
	});

	it("shows progress from the position the rider joined at", () => {
		expect(queueProgress(40, 40)).toBeCloseTo(0.04, 2);
		expect(queueProgress(21, 40)).toBeCloseTo(0.5, 2);
		expect(queueProgress(1, 40)).toBeCloseTo(0.97, 2);
		expect(queueProgress(5, 1)).toBeGreaterThan(0);
	});

	it("rounds the wait up to whole minutes and never promises zero", () => {
		expect(formatWait(20)).toBe(ADMISSION_MESSAGE.ETA_SOON);
		expect(formatWait(61)).toBe(`${ADMISSION_MESSAGE.ETA_ABOUT} 2 ${ADMISSION_MESSAGE.MINUTES}`);
	});

	it("keeps the first position across polls of the same ticket only", () => {
		const first = toStored(admission({ position: 40 }), null);
		expect(first?.firstPosition).toBe(40);
		expect(toStored(admission({ position: 12 }), first)?.firstPosition).toBe(40);
		expect(toStored(admission({ ticketId: "adm_TICKET000002", position: 9 }), first)?.firstPosition).toBe(9);
		expect(toStored(admission({ status: ADMISSION_STATUS.OPEN, ticketId: null }), first)).toBeNull();
	});
});

describe("admission session", () => {
	it("stores the ticket per trip and only reuses a pass that is not about to expire", () => {
		const stored = {
			ticketId: "adm_TICKET000001",
			firstPosition: 3,
			pass: "ADM1.a.b",
			passExpiresAt: NOW + 60_000,
		};
		saveAdmission("trip-1", stored);
		expect(readAdmission("trip-1")).toEqual(stored);
		expect(readAdmission("trip-2")).toBeNull();
		expect(usablePass(stored, NOW)).toBe("ADM1.a.b");
		expect(usablePass(stored, NOW + 45_000)).toBeNull();
		expect(usablePass({ ...stored, pass: null }, NOW)).toBeNull();
		clearAdmission("trip-1");
		expect(readAdmission("trip-1")).toBeNull();
	});

	it("sends the pass header only when the rider holds a pass", () => {
		expect(admissionHeaders(null)).toEqual({});
		expect(admissionHeaders("ADM1.a.b")).toEqual({ [HEADER.ADMISSION_PASS]: "ADM1.a.b" });
	});
});
