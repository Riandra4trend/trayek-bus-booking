import {
	API_PATH,
	BOOKING_STATUS,
	ERROR_CODE,
	HEADER,
	PAYMENT_EVENT_TYPE,
	type TErrorEnvelope,
	type TWebhookAck,
} from "@trayek/contracts";
import { describe, expect, it } from "vitest";
import { api, getBooking, HTTP_METHOD, postWebhook, readJson } from "../helpers/api";
import { paymentEvent, pendingPayment } from "../helpers/payments";

describe("payment webhook security", () => {
	it("rejects a webhook without a valid signature", async () => {
		const { payment } = await pendingPayment();
		const unsigned = await api(API_PATH.PAYMENT_WEBHOOK, {
			method: HTTP_METHOD.POST,
			headers: { [HEADER.CONTENT_TYPE]: "application/json" },
			body: JSON.stringify(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID)),
		});
		expect(unsigned.status).toBe(401);
		expect((await readJson<TErrorEnvelope>(unsigned)).error.code).toBe(ERROR_CODE.WEBHOOK_SIGNATURE_INVALID);
		const forged = await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID), {
			secret: "forged-secret-of-sufficient-length",
		});
		expect(forged.status).toBe(401);
	});

	it("rejects a replayed webhook outside the timestamp window", async () => {
		const { payment } = await pendingPayment();
		const stale = await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID), {
			timestamp: Math.floor(Date.now() / 1000) - 3600,
		});
		expect((await readJson<TErrorEnvelope>(stale)).error.code).toBe(ERROR_CODE.WEBHOOK_TIMESTAMP_STALE);
	});

	it("ignores an event whose amount differs from the held amount", async () => {
		const { held, payment } = await pendingPayment();
		const ack = await readJson<TWebhookAck>(
			await postWebhook(paymentEvent(payment, PAYMENT_EVENT_TYPE.PAID, { amount: 1000 })),
		);
		expect(ack).toMatchObject({ applied: false, reason: "amount_mismatch" });
		expect((await getBooking(held)).status).toBe(BOOKING_STATUS.PENDING_PAYMENT);
	});
});
