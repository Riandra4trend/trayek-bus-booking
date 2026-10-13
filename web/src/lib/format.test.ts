import { describe, expect, it } from "vitest";
import {
	addDaysToDate,
	formatCountdown,
	formatDuration,
	formatRupiah,
	formatTime,
	groupDigits,
	wibDate,
} from "./format";

describe("format", () => {
	it("formats Rupiah without decimals and without a non-breaking space", () => {
		expect(formatRupiah(270000)).toBe("Rp270.000");
		expect(formatRupiah(1250000)).toBe("Rp1.250.000");
	});

	it("shows times in WIB whatever the device time zone", () => {
		expect(formatTime(Date.parse("2026-10-14T00:00:00Z"))).toBe("07.00");
	});

	it("rolls dates over at midnight WIB", () => {
		expect(wibDate(Date.parse("2026-10-14T16:59:00Z"))).toBe("2026-10-14");
		expect(wibDate(Date.parse("2026-10-14T17:00:00Z"))).toBe("2026-10-15");
		expect(addDaysToDate("2026-12-31", 1)).toBe("2027-01-01");
	});

	it("formats durations and countdowns", () => {
		expect(formatDuration(480)).toBe("8j 00m");
		expect(formatDuration(45)).toBe("45m");
		expect(formatCountdown(9 * 60_000 + 5_000)).toBe("09:05");
		expect(formatCountdown(-1)).toBe("00:00");
	});

	it("groups virtual account digits for reading aloud", () => {
		expect(groupDigits("9990123456789012", 4)).toBe("9990 1234 5678 9012");
	});
});
