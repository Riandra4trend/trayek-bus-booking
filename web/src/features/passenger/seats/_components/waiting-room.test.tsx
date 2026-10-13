import { cleanup, render, screen } from "@testing-library/react";
import { ADMISSION_STATUS, type TAdmission } from "@trayek/contracts";
import { afterEach, describe, expect, it } from "vitest";
import { ADMISSION_MESSAGE } from "../../../../messages/admission/message";
import { WaitingRoom } from "./waiting-room";

afterEach(() => {
	cleanup();
});

const admission: TAdmission = {
	status: ADMISSION_STATUS.WAITING,
	roomId: "rte-jkt-smg_2026-10-17",
	ticketId: "adm_TICKET000001",
	position: 21,
	estimatedWaitSeconds: 150,
	pollAfterSeconds: 20,
	pass: null,
	passExpiresAt: null,
};

describe("WaitingRoom", () => {
	it("shows the rider's place, the people ahead, the estimate and the progress", () => {
		render(
			<WaitingRoom
				title="Cirebon → Semarang"
				subtitle="Sab, 17 Okt, 10.35 WIB"
				admission={admission}
				firstPosition={41}
			/>,
		);
		expect(screen.getByText("21")).toBeTruthy();
		expect(screen.getByText(`20 ${ADMISSION_MESSAGE.AHEAD_SUFFIX}`)).toBeTruthy();
		expect(screen.getByText(`${ADMISSION_MESSAGE.ETA_ABOUT} 3 ${ADMISSION_MESSAGE.MINUTES}`)).toBeTruthy();
		const progress = screen.getByRole("progressbar", { name: ADMISSION_MESSAGE.PROGRESS });
		expect(progress.getAttribute("aria-valuenow")).toBe("51");
		expect(screen.getByText(ADMISSION_MESSAGE.NOTE_NOT_HELD)).toBeTruthy();
	});
});
