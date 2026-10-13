import { generateKeyPairSync, randomBytes } from "node:crypto";
import path from "node:path";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

const migrations = await readD1Migrations(path.join(import.meta.dirname, "migrations"));
const testSigningKey = generateKeyPairSync("ed25519").privateKey.export({ format: "jwk" });

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: "./wrangler.jsonc" },
			miniflare: {
				bindings: {
					TEST_MIGRATIONS: migrations,
					WEBHOOK_SECRET: randomBytes(32).toString("hex"),
					TICKET_SIGNING_JWK: JSON.stringify(testSigningKey),
					ADMISSION_SECRET: randomBytes(32).toString("hex"),
					LOG_LEVEL: "error",
				},
			},
		}),
	],
	test: {
		setupFiles: ["./test/helpers/apply-migrations.ts"],
		include: ["test/**/*.test.ts"],
	},
});
