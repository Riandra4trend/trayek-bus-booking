import { createApp } from "./app";
import type { TEnv } from "./env";

export { WaitingRoom } from "./admission/waiting-room";
export { TripInventory } from "./inventory/trip-inventory";

const app = createApp();

export default {
	fetch: (request: Request, env: TEnv, ctx: ExecutionContext): Response | Promise<Response> =>
		app.fetch(request, env, ctx),
} satisfies ExportedHandler<TEnv>;
