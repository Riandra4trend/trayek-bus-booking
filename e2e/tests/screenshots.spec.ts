import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import {
	checkIn,
	copyFirstToken,
	holdAndFillDetails,
	openTripCard,
	payAndOpenTickets,
	pickSeats,
	searchDaysAhead,
	startQris,
	type TBookedTrip,
} from "./flow";
import { configurePeakRoom, openPeakResults, peakDate, surgePeakRoom } from "./peak";

const DOCS = path.join(import.meta.dirname, "..", "..", "docs", "screenshots");
const EXTRA = path.join(import.meta.dirname, "..", "test-results", "extra");
const MOBILE = { width: 390, height: 844 } as const;
const DESKTOP = { width: 1440, height: 900 } as const;

const settle = async (page: Page): Promise<void> => {
	await page.waitForLoadState("networkidle");
	await page.evaluate(async () => {
		await document.fonts.ready;
	});
};

const shoot = async (page: Page, folder: string, name: string): Promise<void> => {
	await settle(page);
	await page.screenshot({ path: path.join(folder, `${name}.png`) });
};

const SHOWCASE_DAYS_AHEAD = 2;
const SHOWCASE_FREE_SEATS = 12;
const MIN_FREE_SEATS = 6;
const SEATS_LEFT = /(\d+) kursi tersisa/;

type TCardSeats = { index: number; free: number };

const freeSeatsOf = (text: string | null): number =>
	Number.parseInt(SEATS_LEFT.exec(text ?? "")?.[1] ?? "0", 10);

const distanceFromShowcase = (entry: TCardSeats): number => Math.abs(entry.free - SHOWCASE_FREE_SEATS);

const showcaseTripIndex = async (page: Page): Promise<number> => {
	const texts = await page.locator("article").allTextContents();
	const scored = texts.map((text, index): TCardSeats => ({ index, free: freeSeatsOf(text) }));
	const usable = scored.filter((entry) => entry.free >= MIN_FREE_SEATS);
	const ranked = (usable.length > 0 ? usable : scored).sort(
		(left, right) => distanceFromShowcase(left) - distanceFromShowcase(right),
	);
	return ranked[0]?.index ?? 0;
};

const otherRiderSeat = async (page: Page): Promise<string | null> => {
	const available = page.locator('button[data-state="available"]');
	return available.nth(Math.min(4, (await available.count()) - 1)).getAttribute("data-seat");
};

const inspectResoldSeat = async (page: Page): Promise<string> => {
	const seatButton = page
		.locator("tbody tr")
		.filter({ hasText: "Dijual ulang" })
		.first()
		.locator("th button");
	const seat = (await seatButton.textContent())?.trim() ?? "";
	await seatButton.click();
	await expect(page.getByRole("heading", { name: `Kursi ${seat}` })).toBeVisible();
	return seat;
};

const passengerScreens = async (page: Page): Promise<{ trip: TBookedTrip; token: string }> => {
	await page.setViewportSize(MOBILE);
	await searchDaysAhead(page, SHOWCASE_DAYS_AHEAD, 2);
	await shoot(page, EXTRA, "search-results");
	const trip = await openTripCard(page, await showcaseTripIndex(page));
	const free = await otherRiderSeat(page);
	await page.request.post(`/api/trips/${trip.tripId}/holds`, {
		data: { fromSeq: trip.fromSeq, toSeq: trip.toSeq, seats: [free] },
	});
	await page.reload();
	await pickSeats(page, 2);
	await page.getByRole("heading", { name: "Ruas Anda" }).evaluate((heading) => {
		window.scrollTo(0, heading.getBoundingClientRect().top + window.scrollY - 92);
	});
	await shoot(page, DOCS, "01-seat-map-leg-aware");

	await holdAndFillDetails(page);
	await startQris(page);
	await page.getByText("Menunggu konfirmasi pembayaran").scrollIntoViewIfNeeded();
	await shoot(page, EXTRA, "payment-qris-hold");

	await payAndOpenTickets(page);
	await page.evaluate(() => window.scrollTo(0, 0));
	await shoot(page, DOCS, "03-signed-e-ticket");
	const token = await copyFirstToken(page);
	expect(token.startsWith("TRY1.")).toBe(true);
	return { trip, token };
};

const operatorScreens = async (page: Page, trip: TBookedTrip, token: string): Promise<void> => {
	await page.setViewportSize(DESKTOP);
	await page.goto(`/operator/perjalanan/${trip.tripId}?ruas=${trip.fromSeq}`);
	await expect(page.getByText("Kursi × ruas")).toBeVisible();
	await inspectResoldSeat(page);
	await page.evaluate(() => window.scrollTo(0, 0));
	await shoot(page, DOCS, "04-operator-seat-matrix");

	await page.goto(`/operator/boarding?tanggal=${trip.serviceDate}&trip=${trip.tripId}&stop=${trip.fromSeq}`);
	await checkIn(page, token);
	await expect(page.getByText("Boleh naik").first()).toBeVisible();
	await shoot(page, EXTRA, "boarding-check-in");

	await page.goto(`/operator/perjalanan/${trip.tripId}?tab=manifes&stop=${trip.fromSeq}`);
	await expect(page.getByText("Rina Pratama").first()).toBeVisible();
	await shoot(page, DOCS, "05-manifest-per-stop");
	await page.goto(`/operator?tanggal=${trip.serviceDate}`);
	await shoot(page, EXTRA, "operator-trips");
	await page.goto("/operator/pendapatan");
	await shoot(page, EXTRA, "revenue");
};

const peakScreens = async (page: Page): Promise<void> => {
	await configurePeakRoom(page, 60, 10);
	await surgePeakRoom(page, 160);
	await page.setViewportSize(MOBILE);
	await openPeakResults(page);
	await shoot(page, EXTRA, "search-results-peak");
	const gatedTrip = page.locator("article").filter({ hasText: "Antrean aktif" }).first();
	await gatedTrip.getByRole("link", { name: "Pilih kursi" }).click();
	await expect(page.getByText("Banyak penumpang sedang memesan perjalanan ini")).toBeVisible();
	await shoot(page, DOCS, "02-waiting-room-peak-day");

	await page.setViewportSize(DESKTOP);
	await page.goto(`/operator/ruang-tunggu?tanggal=${peakDate()}`);
	await expect(page.getByText("Sedang antre").first()).toBeVisible();
	await shoot(page, EXTRA, "operator-waiting-rooms");
};

test("capture the product screens with synthetic data", async ({ page }) => {
	const booked = await passengerScreens(page);
	await operatorScreens(page, booked.trip, booked.token);
	await peakScreens(page);
	await page.setViewportSize(MOBILE);
	await page.goto("/");
	await shoot(page, EXTRA, "search-home");
	await page.goto("/operator");
	await shoot(page, EXTRA, "operator-mobile");
});
