import { expect, type Page } from "@playwright/test";
import { SEARCH, wibDate } from "./flow";

const DAY_MS = 24 * 60 * 60 * 1000;

export const PEAK = { routeId: "rte-jkt-smg", daysAhead: 3 } as const;

export const peakDate = (): string => wibDate(Date.now() + PEAK.daysAhead * DAY_MS);

export const configurePeakRoom = async (page: Page, ratePerMinute: number, burst: number): Promise<void> => {
	const response = await page.request.put(`/api/operator/waiting-rooms/${PEAK.routeId}/${peakDate()}`, {
		data: { enabled: true, ratePerMinute, burst },
	});
	expect(response.status()).toBe(200);
};

export const surgePeakRoom = async (page: Page, arrivals: number): Promise<void> => {
	const response = await page.request.post(`/api/dev/waiting-rooms/${PEAK.routeId}/${peakDate()}/surge`, {
		data: { arrivals },
	});
	expect(response.status()).toBe(200);
};

export const openPeakResults = async (page: Page): Promise<void> => {
	await page.goto(`/cari?dari=${SEARCH.from}&ke=${SEARCH.to}&tanggal=${peakDate()}&penumpang=1`);
	await expect(page.getByRole("link", { name: "Pilih kursi" }).first()).toBeVisible();
};

export const tripIdFromUrl = (url: string): string =>
	decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "");
