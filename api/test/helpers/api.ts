import { env, exports } from "cloudflare:workers";
import { A } from "@mobily/ts-belt";
import {
	API_PATH,
	fillPath,
	HEADER,
	PAYMENT_METHOD,
	SIMULATED_OUTCOME,
	type TBooking,
	type THoldCreated,
	type TPayment,
	type TPaymentMethod,
	type TSimulatedOutcome,
	type TWebhookAck,
	type TWebhookEvent,
} from "@trayek/contracts";
import { signWebhook } from "../../src/payments/webhook-signature";

const ORIGIN = "http://trayek.test";
const JSON_TYPE = "application/json";
const CREATED = 201;

export const HTTP_METHOD = {
	GET: "GET",
	POST: "POST",
	PUT: "PUT",
	DELETE: "DELETE",
} as const;
export type THttpMethod = (typeof HTTP_METHOD)[keyof typeof HTTP_METHOD];

const worker = (): Fetcher => (exports as unknown as { default: Fetcher }).default;

export const api = (path: string, init?: RequestInit): Promise<Response> =>
	worker().fetch(`${ORIGIN}${path}`, init);

export const sendJson = (
	method: THttpMethod,
	path: string,
	body: unknown,
	headers: Record<string, string> = {},
): Promise<Response> =>
	api(path, {
		method,
		headers: { [HEADER.CONTENT_TYPE]: JSON_TYPE, ...headers },
		body: JSON.stringify(body),
	});

export const readJson = async <T>(response: Response): Promise<T> => (await response.json()) as T;

export type THeld = { code: string; token: string; booking: TBooking };

export const holdSeats = async (
	tripId: string,
	fromSeq: number,
	toSeq: number,
	seats: readonly string[],
	headers: Record<string, string> = {},
): Promise<Response> =>
	sendJson(HTTP_METHOD.POST, fillPath(API_PATH.TRIP_HOLDS, { tripId }), { fromSeq, toSeq, seats }, headers);

export const holdOk = async (
	tripId: string,
	fromSeq: number,
	toSeq: number,
	seats: readonly string[],
	headers: Record<string, string> = {},
): Promise<THeld> => {
	const response = await holdSeats(tripId, fromSeq, toSeq, seats, headers);
	if (response.status !== CREATED) {
		throw new Error(`hold failed with ${response.status}: ${await response.text()}`);
	}
	const created = await readJson<THoldCreated>(response);
	return { code: created.booking.code, token: created.accessToken, booking: created.booking };
};

export const tokenHeader = (token: string): Record<string, string> => ({ [HEADER.BOOKING_TOKEN]: token });

export const passHeader = (pass: string): Record<string, string> => ({ [HEADER.ADMISSION_PASS]: pass });

export const addPassengers = (held: THeld): Promise<Response> =>
	sendJson(
		HTTP_METHOD.PUT,
		fillPath(API_PATH.BOOKING_PASSENGERS, { code: held.code }),
		{
			contact: { name: "Penumpang Uji", phone: "0812-0000-1234", email: null },
			passengers: A.mapWithIndex(held.booking.seats, (index, seat) => ({
				seat,
				name: `Penumpang Uji ${index + 1}`,
			})),
		},
		tokenHeader(held.token),
	);

export const pay = async (held: THeld, method: TPaymentMethod = PAYMENT_METHOD.QRIS): Promise<TPayment> => {
	const response = await sendJson(
		HTTP_METHOD.POST,
		fillPath(API_PATH.BOOKING_PAYMENTS, { code: held.code }),
		{ method },
		tokenHeader(held.token),
	);
	return readJson<TPayment>(response);
};

export const simulate = async (
	paymentId: string,
	outcome: TSimulatedOutcome = SIMULATED_OUTCOME.PAID,
): Promise<TWebhookAck> =>
	readJson<TWebhookAck>(
		await sendJson(HTTP_METHOD.POST, fillPath(API_PATH.DEV_SIMULATE_PAYMENT, { paymentId }), { outcome }),
	);

export const getBooking = async (held: THeld): Promise<TBooking> =>
	readJson<TBooking>(
		await api(fillPath(API_PATH.BOOKING, { code: held.code }), { headers: tokenHeader(held.token) }),
	);

export type TWebhookOptions = {
	timestamp?: number;
	secret?: string;
};

export const postWebhook = async (event: TWebhookEvent, options: TWebhookOptions = {}): Promise<Response> => {
	const rawBody = JSON.stringify(event);
	const timestamp = options.timestamp ?? Math.floor(Date.now() / 1000);
	const signature = await signWebhook(options.secret ?? env.WEBHOOK_SECRET ?? "", timestamp, rawBody);
	return api(API_PATH.PAYMENT_WEBHOOK, {
		method: HTTP_METHOD.POST,
		headers: {
			[HEADER.CONTENT_TYPE]: JSON_TYPE,
			[HEADER.TIMESTAMP]: String(timestamp),
			[HEADER.SIGNATURE]: signature,
		},
		body: rawBody,
	});
};
