import { expect, test } from "@playwright/test";
import { openFirstTrip, SEARCH, searchTomorrow, type TBookedTrip } from "./flow";
import { peakDate } from "./peak";

test.use({ viewport: { width: 390, height: 844 } });

const phonePages = (trip: TBookedTrip): readonly string[] => [
	"/",
	`/cari?dari=${SEARCH.from}&ke=${SEARCH.to}&tanggal=${trip.serviceDate}&penumpang=1`,
	`/perjalanan/${trip.tripId}?naik=${trip.fromSeq}&turun=${trip.toSeq}&penumpang=1`,
	"/operator",
	`/operator/perjalanan/${trip.tripId}`,
	`/operator/perjalanan/${trip.tripId}?tab=manifes`,
	"/operator/boarding",
	"/operator/pendapatan",
	`/operator/ruang-tunggu?tanggal=${peakDate()}`,
];

test("every main screen fits a 390 px phone without sideways page scrolling", async ({ page }) => {
	await searchTomorrow(page, 1);
	const trip = await openFirstTrip(page);
	for (const path of phonePages(trip)) {
		await page.goto(path);
		await page.waitForLoadState("networkidle");
		await expect(page.locator(".skeleton")).toHaveCount(0);
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
		expect(overflow, path).toBeLessThanOrEqual(0);
	}
});
