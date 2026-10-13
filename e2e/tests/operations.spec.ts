import { expect, test } from "@playwright/test";
import { openFirstTrip, searchTomorrow } from "./flow";
import { configurePeakRoom, openPeakResults, surgePeakRoom, tripIdFromUrl } from "./peak";

test.use({ viewport: { width: 390, height: 844 } });

test("on a peak day a rider queues in the waiting room, is admitted in turn and holds a seat", async ({
	page,
}) => {
	await configurePeakRoom(page, 60, 1);
	await surgePeakRoom(page, 5);
	await openPeakResults(page);
	const gatedTrip = page.locator("article").filter({ hasText: "Antrean aktif" }).first();
	await expect(gatedTrip).toBeVisible();
	await gatedTrip.getByRole("link", { name: "Pilih kursi" }).click();
	await expect(page.getByText("Banyak penumpang sedang memesan perjalanan ini")).toBeVisible();
	await expect(page.getByRole("progressbar", { name: "Kemajuan antrean" })).toBeVisible();

	await expect(page.locator('button[data-state="available"]').first()).toBeVisible({ timeout: 45_000 });
	await expect(page.getByText(/Akses pilih kursi dari ruang tunggu berlaku sampai/)).toBeVisible();
	const tripId = tripIdFromUrl(page.url());
	const withoutPass = await page.request.post(`/api/trips/${tripId}/holds`, {
		data: { fromSeq: 2, toSeq: 5, seats: ["8D"] },
	});
	expect(withoutPass.status()).toBe(428);

	await page.locator('button[data-state="available"]').first().click();
	await page.getByRole("button", { name: /Tahan kursi/ }).click();
	await expect(page).toHaveURL(/\/penumpang$/);
});

test("the operator blocks a free seat and riders then see it as not for sale", async ({ page }) => {
	await searchTomorrow(page, 1);
	const trip = await openFirstTrip(page);
	const seat = (await page.locator('button[data-state="available"]').last().getAttribute("data-seat")) ?? "";

	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(`/operator/perjalanan/${trip.tripId}?kursi=${seat}`);
	await page.getByRole("button", { name: "Blokir kursi" }).click();
	await expect(page.getByRole("button", { name: "Buka blokir" })).toBeVisible();
	await expect(page.locator(`button[data-seat="${seat}"]`)).toHaveAttribute("data-state", "blocked");

	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(`/perjalanan/${trip.tripId}?naik=${trip.fromSeq}&turun=${trip.toSeq}&penumpang=1`);
	await expect(page.locator(`button[data-seat="${seat}"]`)).toHaveAttribute("data-state", "blocked");
	const refused = await page.request.post(`/api/trips/${trip.tripId}/holds`, {
		data: { fromSeq: trip.fromSeq, toSeq: trip.toSeq, seats: [seat] },
	});
	expect(refused.status()).toBe(409);

	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(`/operator/perjalanan/${trip.tripId}?kursi=${seat}`);
	await page.getByRole("button", { name: "Buka blokir" }).click();
	await expect(page.getByRole("button", { name: "Blokir kursi" })).toBeVisible();
});
