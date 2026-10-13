const origin = process.env.TRAYEK_ORIGIN ?? "http://127.0.0.1:8787";
const attempts = 30;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (let attempt = 1; attempt <= attempts; attempt += 1) {
	try {
		const response = await fetch(`${origin}/api/dev/seed`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ seed: 2026, pastDays: 7, futureDays: 7 }),
		});
		const body = await response.json();
		console.log(JSON.stringify(body));
		process.exit(response.ok ? 0 : 1);
	} catch {
		await wait(1000);
	}
}
console.error(`Could not reach ${origin}; start the API with npm run dev:api first.`);
process.exit(1);
