import type { FullConfig } from "@playwright/test";

const globalSetup = async (config: FullConfig): Promise<void> => {
	const baseURL = config.projects[0]?.use.baseURL ?? "http://127.0.0.1:8788";
	const response = await fetch(`${baseURL}/api/dev/seed`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ seed: 2026, pastDays: 7, futureDays: 7 }),
	});
	if (!response.ok) {
		throw new Error(`Seeding failed with ${response.status}: ${await response.text()}`);
	}
};

export default globalSetup;
