import type { D1Migration } from "cloudflare:test";
import type { TEnv } from "../src/env";

declare global {
	namespace Cloudflare {
		interface Env extends TEnv {
			TEST_MIGRATIONS: D1Migration[];
		}
	}
}
