import { ADMISSION_STATUS, type TAdmission } from "@trayek/contracts";
import { match } from "ts-pattern";
import type { TStoredAdmission } from "../../../../lib/admission-session";
import { ADMISSION_MESSAGE } from "../../../../messages/admission/message";

const SECONDS_PER_MINUTE = 60;
const MIN_PROGRESS = 0.04;
const MAX_PROGRESS = 0.97;

export const ADMISSION_PHASE = {
	OPEN: "open",
	CHECKING: "checking",
	WAITING: "waiting",
	ADMITTED: "admitted",
	ERROR: "error",
} as const;
export type TAdmissionPhase = (typeof ADMISSION_PHASE)[keyof typeof ADMISSION_PHASE];

export const phaseOf = (admission: TAdmission): TAdmissionPhase =>
	match(admission.status)
		.with(ADMISSION_STATUS.OPEN, () => ADMISSION_PHASE.OPEN)
		.with(ADMISSION_STATUS.WAITING, () => ADMISSION_PHASE.WAITING)
		.with(ADMISSION_STATUS.ADMITTED, () => ADMISSION_PHASE.ADMITTED)
		.with(ADMISSION_STATUS.EXPIRED, () => ADMISSION_PHASE.CHECKING)
		.exhaustive();

export const queueProgress = (position: number, firstPosition: number): number => {
	const span = Math.max(firstPosition, position, 1);
	const done = 1 - (position - 1) / span;
	return Math.min(MAX_PROGRESS, Math.max(MIN_PROGRESS, done));
};

export const formatWait = (seconds: number): string =>
	seconds < SECONDS_PER_MINUTE
		? ADMISSION_MESSAGE.ETA_SOON
		: `${ADMISSION_MESSAGE.ETA_ABOUT} ${Math.ceil(seconds / SECONDS_PER_MINUTE)} ${ADMISSION_MESSAGE.MINUTES}`;

export const toStored = (
	admission: TAdmission,
	previous: TStoredAdmission | null,
): TStoredAdmission | null =>
	admission.ticketId === null
		? null
		: {
				ticketId: admission.ticketId,
				firstPosition:
					previous !== null && previous.ticketId === admission.ticketId
						? previous.firstPosition
						: admission.position,
				pass: admission.pass,
				passExpiresAt: admission.passExpiresAt,
			};

export const fromStoredPass = (stored: TStoredAdmission, pass: string): TAdmission => ({
	status: ADMISSION_STATUS.ADMITTED,
	roomId: null,
	ticketId: stored.ticketId,
	position: 0,
	estimatedWaitSeconds: 0,
	pollAfterSeconds: 0,
	pass,
	passExpiresAt: stored.passExpiresAt,
});
