import { expect, test } from "@playwright/test";
import {
	checkIn,
	copyFirstToken,
	holdAndFillDetails,
	openFirstTrip,
	payAndOpenTickets,
	pickSeats,
	RIDER,
	searchTomorrow,
	startQris,
} from "./flow";

test.use({ viewport: { width: 390, height: 844 } });

test("a rider books two seats on a later leg, pays by QRIS and the crew boards them once", async ({
	page,
}) => {
	await searchTomorrow(page, 2);
	const trip = await openFirstTrip(page);
	expect(trip.fromSeq).toBeGreaterThan(0);
	await pickSeats(page, 2);
	await holdAndFillDetails(page);
	await expect(page.getByRole("timer")).toBeVisible();
	await startQris(page);
	await payAndOpenTickets(page);
	await expect(page.getByText(RIDER.companion)).toBeVisible();
	const token = await copyFirstToken(page);
	expect(token.startsWith("TRY1.")).toBe(true);

	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(`/operator/boarding?tanggal=${trip.serviceDate}&trip=${trip.tripId}&stop=0`);
	await checkIn(page, token);
	await expect(page.getByText("Tiket ditolak").first()).toBeVisible();
	await expect(page.getByText("Penumpang ini naik di").first()).toBeVisible();

	await page.goto(`/operator/boarding?tanggal=${trip.serviceDate}&trip=${trip.tripId}&stop=${trip.fromSeq}`);
	await checkIn(page, token);
	await expect(page.getByText("Boleh naik").first()).toBeVisible();
	await checkIn(page, token);
	await expect(page.getByText("Sudah naik sebelumnya").first()).toBeVisible();
	await checkIn(page, `${token.slice(0, -6)}AAAAAA`);
	await expect(page.getByText("Kode tiket tidak valid atau sudah diubah.").first()).toBeVisible();

	await page.goto(`/operator/perjalanan/${trip.tripId}?tab=manifes`);
	await expect(page.getByText(RIDER.name).first()).toBeVisible();
	await expect(page.getByText(/^Naik (\S+, \d{1,2} \S+, )?\d{2}\.\d{2}$/).first()).toBeVisible();
});

test("a seat held by one rider shows as held to the next rider on overlapping legs", async ({ page }) => {
	await searchTomorrow(page, 1);
	const trip = await openFirstTrip(page);
	const free = await page.locator('button[data-state="available"]').first().getAttribute("data-seat");
	const response = await page.request.post(`/api/trips/${trip.tripId}/holds`, {
		data: { fromSeq: trip.fromSeq, toSeq: trip.toSeq, seats: [free] },
	});
	expect(response.status()).toBe(201);
	await page.reload();
	await expect(page.locator(`button[data-seat="${free}"]`)).toHaveAttribute("data-state", "held");
	const conflict = await page.request.post(`/api/trips/${trip.tripId}/holds`, {
		data: { fromSeq: trip.fromSeq, toSeq: trip.toSeq, seats: [free] },
	});
	expect(conflict.status()).toBe(409);
});
