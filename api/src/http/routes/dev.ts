import { API_PATH, seedInputSchema } from "@trayek/contracts";
import { Hono } from "hono";
import { requestDeps, type THonoEnv } from "../../platform/http/types";
import { parseJson, parseWith, VALIDATION_LOCATION } from "../../platform/http/validate";
import { seedDemoData } from "../../seed/seed-service";

export const devRoutes = new Hono<THonoEnv>();

devRoutes.post(API_PATH.DEV_SEED, async (c) => {
	const raw = (await c.req.text()).trim();
	const input = parseWith(seedInputSchema, raw.length === 0 ? {} : parseJson(raw), VALIDATION_LOCATION.BODY);
	return c.json(await seedDemoData(requestDeps(c), input));
});
