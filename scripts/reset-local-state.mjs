import { rmSync } from "node:fs";
import path from "node:path";

const state = path.join(import.meta.dirname, "..", "api", ".wrangler", "state");
rmSync(state, { recursive: true, force: true });
console.log(`Removed local D1 and Durable Object state at ${state}`);
