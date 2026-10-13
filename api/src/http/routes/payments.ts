import { API_PATH, ERROR_CODE, HEADER, simulateInputSchema } from "@trayek/contracts";
import { Hono } from "hono";
import { buildMockEvent, eventTypeFor } from "../../payments/mock-provider";
import { findPaymentById } from "../../payments/payment-repo";
import { processEvent, verifySignedRequest } from "../../payments/webhook-service";
import { signWebhook } from "../../payments/webhook-signature";
import { requireSecret } from "../../platform/config";
import { ensure, required } from "../../platform/errors";
import { requestDeps, type THonoEnv } from "../../platform/http/types";
import { parseBody } from "../../platform/http/validate";
import { toEpochSeconds } from "../../platform/time";
import { ticketKeys } from "../../tickets/ticket-keys";
import { PATH_PARAM, pathParam } from "../params";

export const paymentRoutes = new Hono<THonoEnv>();

paymentRoutes.post(API_PATH.PAYMENT_WEBHOOK, async (c) => {
	const deps = requestDeps(c);
	const event = await verifySignedRequest(deps, {
		rawBody: await c.req.text(),
		timestamp: c.req.header(HEADER.TIMESTAMP),
		signature: c.req.header(HEADER.SIGNATURE),
	});
	return c.json(await processEvent(deps, event));
});

paymentRoutes.get(API_PATH.TICKET_PUBLIC_KEY, async (c) => {
	const keys = await ticketKeys(c.env.TICKET_SIGNING_JWK);
	return c.json({ keys: [keys.publicJwk] });
});

paymentRoutes.post(API_PATH.DEV_SIMULATE_PAYMENT, async (c) => {
	const deps = requestDeps(c);
	ensure(deps.config.demoMode, ERROR_CODE.DEMO_DISABLED);
	const input = await parseBody(c, simulateInputSchema);
	const payment = required(
		await findPaymentById(c.env.DB, pathParam(c, PATH_PARAM.PAYMENT_ID)),
		ERROR_CODE.PAYMENT_NOT_FOUND,
	);
	const rawBody = JSON.stringify(buildMockEvent(payment, eventTypeFor(input.outcome), deps.now));
	const timestamp = toEpochSeconds(deps.now);
	const signature = await signWebhook(requireSecret(c.env.WEBHOOK_SECRET), timestamp, rawBody);
	const event = await verifySignedRequest(deps, { rawBody, timestamp: String(timestamp), signature });
	return c.json(await processEvent(deps, event));
});
