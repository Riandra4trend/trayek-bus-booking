import { env } from "cloudflare:workers";
import { PAYMENT_METHOD, type TPayment, type TWebhookEvent } from "@trayek/contracts";
import { MOCK_PROVIDER } from "../../src/payments/mock-provider";
import { addPassengers, holdOk, pay, type THeld } from "./api";
import { createTrip } from "./fixtures";

export type TPendingPayment = {
	held: THeld;
	payment: TPayment;
	tripId: string;
};

export const paymentEvent = (
	payment: TPayment,
	type: TWebhookEvent["type"],
	overrides: Partial<TWebhookEvent["data"]> = {},
): TWebhookEvent => ({
	id: `evt-${crypto.randomUUID()}`,
	type,
	created: Math.floor(Date.now() / 1000),
	data: {
		payment_ref: `${MOCK_PROVIDER.REF_PREFIX}${payment.id}`,
		amount: payment.amount,
		method: payment.method,
		...overrides,
	},
});

export const pendingPayment = async (
	seats: readonly string[] = ["1A"],
	fromSeq = 0,
	toSeq = 3,
): Promise<TPendingPayment> => {
	const trip = await createTrip();
	const held = await holdOk(trip.tripId, fromSeq, toSeq, seats);
	await addPassengers(held);
	return { held, payment: await pay(held, PAYMENT_METHOD.VIRTUAL_ACCOUNT), tripId: trip.tripId };
};

export const ticketCount = async (code: string): Promise<number> => {
	const row = await env.DB.prepare(
		"SELECT COUNT(*) AS n FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE b.code = ?",
	)
		.bind(code)
		.first<{ n: number }>();
	return row?.n ?? 0;
};

export const expireHoldNow = async (code: string): Promise<void> => {
	await env.DB.prepare("UPDATE bookings SET expires_at = 0 WHERE code = ?").bind(code).run();
};
