import type { Context } from "hono";
import type { TEnv } from "../../env";
import type { TConfig } from "../config";
import type { TLogger } from "../logger";

export const CONTEXT_KEY = {
	REQUEST_ID: "requestId",
	LOGGER: "logger",
	CONFIG: "config",
} as const;

export type THonoEnv = {
	Bindings: TEnv;
	Variables: {
		[CONTEXT_KEY.REQUEST_ID]: string;
		[CONTEXT_KEY.LOGGER]: TLogger;
		[CONTEXT_KEY.CONFIG]: TConfig;
	};
};

export type TAppContext = Context<THonoEnv>;

export type TRequestDeps = {
	env: TEnv;
	config: TConfig;
	logger: TLogger;
	now: number;
};

export const requestDeps = (c: TAppContext): TRequestDeps => ({
	env: c.env,
	config: c.get(CONTEXT_KEY.CONFIG),
	logger: c.get(CONTEXT_KEY.LOGGER),
	now: Date.now(),
});
