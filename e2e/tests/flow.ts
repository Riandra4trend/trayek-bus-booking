import { expect, type Page } from "@playwright/test";

export const SEARCH = { from: "CRB", to: "SMG" } as const;
export const RIDER = { name: "Rina Pratama", phone: "0812 0000 4321", companion: "Bagas Saputra" } as const;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type TBookedTrip = {
	tripId: string;
	fromSeq: number;
	toSeq: number;
	serviceDate: string;
};

export const wibDate = (epochMs: number): string =>
	new Date(epochMs + WIB_OFFSET_MS).toISOString().slice(0, 10);

export const searchTomorrow = async (page: Page, pax: number): Promise<void> => {
	await page.goto("/");
	await page.getByLabel("Dari").selectOption(SEARCH.from);
	await page.getByLabel("Ke").selectOption(SEARCH.to);
	await page.getByRole("button", { name: "Besok" }).click();
	for (let added = 1; added < pax; added += 1) {
		await page.getByRole("button", { name: "Tambah penumpang" }).click();
	}
	await page.getByRole("button", { name: "Cari perjalanan" }).click();
	await expect(page).toHaveURL(/\/cari\?/);
	await expect(page.getByRole("link", { name: "Pilih kursi" }).first()).toBeVisible();
};

export const searchDaysAhead = async (page: Page, daysAhead: number, pax: number): Promise<void> => {
	const date = wibDate(Date.now() + daysAhead * DAY_MS);
	await page.goto(`/cari?dari=${SEARCH.from}&ke=${SEARCH.to}&tanggal=${date}&penumpang=${pax}`);
	await expect(page.getByRole("link", { name: "Pilih kursi" }).first()).toBeVisible();
};

const bookedTripOnPage = async (page: Page): Promise<TBookedTrip> => {
	await expect(page).toHaveURL(/\/perjalanan\//);
	await expect(page.locator('button[data-state="available"]').first()).toBeVisible();
	const url = new URL(page.url());
	const tripId = decodeURIComponent(url.pathname.split("/").pop() ?? "");
	const trip = (await (await page.request.get(`/api/trips/${tripId}`)).json()) as { departsAt: number };
	return {
		tripId,
		fromSeq: Number(url.searchParams.get("naik")),
		toSeq: Number(url.searchParams.get("turun")),
		serviceDate: wibDate(trip.departsAt),
	};
};

export const openTrip = async (page: Page, index: number): Promise<TBookedTrip> => {
	const links = page.getByRole("link", { name: "Pilih kursi" });
	const count = await links.count();
	await links.nth(Math.min(index, count - 1)).click();
	return bookedTripOnPage(page);
};

export const openTripCard = async (page: Page, cardIndex: number): Promise<TBookedTrip> => {
	await page.locator("article").nth(cardIndex).getByRole("link", { name: "Pilih kursi" }).click();
	return bookedTripOnPage(page);
};

export const openFirstTrip = (page: Page): Promise<TBookedTrip> => openTrip(page, 0);

export const pickSeats = async (page: Page, count: number): Promise<void> => {
	for (let picked = 0; picked < count; picked += 1) {
		await page.locator('button[data-state="available"]').first().click();
	}
	await expect(page.locator('button[data-state="yours"]')).toHaveCount(count);
};

export const holdAndFillDetails = async (page: Page): Promise<string> => {
	await page.getByRole("button", { name: /Tahan kursi/ }).click();
	await expect(page).toHaveURL(/\/penumpang$/);
	await page.getByLabel("Nama lengkap").fill(RIDER.name);
	await page.getByLabel("Nomor WhatsApp").fill(RIDER.phone);
	await page
		.getByLabel(/^Penumpang kursi /)
		.nth(1)
		.fill(RIDER.companion);
	const code = page.url().split("/pesanan/")[1]?.split("/")[0] ?? "";
	await page.getByRole("button", { name: /Lanjut ke pembayaran/ }).click();
	await expect(page).toHaveURL(/\/bayar$/);
	return code;
};

export const startQris = async (page: Page): Promise<void> => {
	await page.getByRole("button", { name: /QRIS/ }).click();
	await expect(page.getByText("Menunggu konfirmasi pembayaran")).toBeVisible();
};

export const payAndOpenTickets = async (page: Page): Promise<void> => {
	await page.getByRole("button", { name: "Simulasikan bayar berhasil" }).click();
	await expect(page).toHaveURL(/\/tiket$/, { timeout: 20_000 });
	await expect(page.locator("[data-ticket]")).toHaveCount(2);
};

export const copyFirstToken = async (page: Page): Promise<string> => {
	await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.getByRole("button", { name: "Salin kode tiket" }).first().click();
	await expect(page.getByRole("button", { name: "Tersalin" })).toBeVisible();
	return page.evaluate(() => navigator.clipboard.readText());
};

export const checkIn = async (page: Page, token: string): Promise<void> => {
	await page.getByLabel("Kode tiket").fill(token);
	await page.getByRole("button", { name: "Periksa tiket" }).click();
};
