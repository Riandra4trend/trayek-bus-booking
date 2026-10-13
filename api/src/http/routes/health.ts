import { API_PATH, HEALTH_STATUS, type THealth } from "@trayek/contracts";
import { Hono } from "hono";
import { CONTEXT_KEY, type TAppContext, type THonoEnv } from "../../platform/http/types";
import { APP_VERSION, SERVICE_NAME } from "../../version";

export const healthRoutes = new Hono<THonoEnv>();

const health = (c: TAppContext): THealth => ({
	status: HEALTH_STATUS.OK,
	service: SERVICE_NAME,
	version: APP_VERSION,
	env: c.get(CONTEXT_KEY.CONFIG).environment,
	time: new Date().toISOString(),
});

healthRoutes.get(API_PATH.HEALTH, (c) => c.json(health(c)));
healthRoutes.get(API_PATH.API_HEALTH, (c) => c.json(health(c)));
