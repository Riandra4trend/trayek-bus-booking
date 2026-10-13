import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.E2E_PORT ?? "8788";
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
	testDir: "./tests",
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 90_000,
	reporter: [["list"]],
	globalSetup: "./global-setup.ts",
	use: {
		baseURL: BASE_URL,
		channel: "chrome",
		locale: "id-ID",
		timezoneId: "Asia/Jakarta",
		trace: "retain-on-failure",
	},
	projects: [
		{ name: "booking", testMatch: /(booking|operations|responsive)\.spec\.ts/ },
		{ name: "screenshots", testMatch: /screenshots\.spec\.ts/ },
	],
	webServer: {
		command: "node scripts/start-server.mjs",
		url: `${BASE_URL}/health`,
		timeout: 240_000,
		reuseExistingServer: false,
		stdout: "ignore",
		stderr: "pipe",
	},
	expect: { timeout: 15_000 },
});

export const MOBILE = { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };
