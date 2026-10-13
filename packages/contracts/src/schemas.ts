import { A } from "@mobily/ts-belt";
import { z } from "zod";
import {
	ADMISSION_LIMIT,
	BOOKING_LIMIT,
	PAYMENT_EVENT_TYPE,
	PAYMENT_METHOD,
	SALES_CHANNEL,
	SIMULATED_OUTCOME,
} from "./keys";

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SEAT_LABEL_PATTERN = /^\d{1,2}[A-D]$/;
const CITY_CODE_PATTERN = /^[A-Z]{3}$/;
const ROUTE_ID_PATTERN = /^[A-Za-z0-9-]{3,64}$/;
const OPAQUE_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const INDONESIAN_MOBILE_PATTERN = /^\+628\d{7,11}$/;

export const normalizePhone = (raw: string): string => {
	const digits = raw.replace(/[\s().-]/g, "");
	const withoutPlus = digits.startsWith("+") ? digits.slice(1) : digits;
	const national = withoutPlus.startsWith("62") ? withoutPlus.slice(2) : withoutPlus;
	const trimmed = national.startsWith("0") ? national.slice(1) : national;
	return `+62${trimmed}`;
};

const personName = z.string().trim().min(BOOKING_LIMIT.MIN_NAME_LENGTH).max(BOOKING_LIMIT.MAX_NAME_LENGTH);

const seatList = z
	.array(z.string().regex(SEAT_LABEL_PATTERN))
	.min(1)
	.max(BOOKING_LIMIT.MAX_SEATS)
	.refine((seats) => A.length(A.uniq(seats)) === A.length(seats));

export const phoneSchema = z
	.string()
	.trim()
	.transform(normalizePhone)
	.pipe(z.string().regex(INDONESIAN_MOBILE_PATTERN));

export const searchQuerySchema = z.object({
	from: z.string().regex(CITY_CODE_PATTERN),
	to: z.string().regex(CITY_CODE_PATTERN),
	date: z.string().regex(DATE_PATTERN),
	pax: z.coerce.number().int().min(1).max(BOOKING_LIMIT.MAX_SEATS).default(1),
});
export type TSearchQuery = z.infer<typeof searchQuerySchema>;

export const segmentQuerySchema = z.object({
	from: z.coerce.number().int().min(0),
	to: z.coerce.number().int().min(1),
});
export type TSegmentQuery = z.infer<typeof segmentQuerySchema>;

export const holdInputSchema = z.object({
	fromSeq: z.number().int().min(0),
	toSeq: z.number().int().min(1),
	seats: seatList,
	channel: z.enum(SALES_CHANNEL).default(SALES_CHANNEL.WEB),
});
export type THoldInput = z.infer<typeof holdInputSchema>;

export const contactSchema = z.object({
	name: personName,
	phone: phoneSchema,
	email: z.email().nullable().default(null),
});
export type TContactInput = z.infer<typeof contactSchema>;

export const passengersInputSchema = z.object({
	contact: contactSchema,
	passengers: z
		.array(z.object({ seat: z.string().regex(SEAT_LABEL_PATTERN), name: personName }))
		.min(1)
		.max(BOOKING_LIMIT.MAX_SEATS),
});
export type TPassengersInput = z.infer<typeof passengersInputSchema>;

export const paymentCreateSchema = z.object({
	method: z.enum(PAYMENT_METHOD),
});
export type TPaymentCreateInput = z.infer<typeof paymentCreateSchema>;

export const simulateInputSchema = z.object({
	outcome: z.enum(SIMULATED_OUTCOME),
});
export type TSimulateInput = z.infer<typeof simulateInputSchema>;

export const webhookEventSchema = z.object({
	id: z.string().min(8).max(80),
	type: z.enum(PAYMENT_EVENT_TYPE),
	created: z.number().int().positive(),
	data: z.object({
		payment_ref: z.string().min(8).max(80),
		amount: z.number().int().nonnegative(),
		method: z.enum(PAYMENT_METHOD),
	}),
});
export type TWebhookEvent = z.infer<typeof webhookEventSchema>;

export const checkInInputSchema = z.object({
	token: z.string().trim().min(20).max(1024),
	tripId: z.string().min(4).max(80),
	stopSeq: z.number().int().min(0),
});
export type TCheckInInput = z.infer<typeof checkInInputSchema>;

export const operatorDateQuerySchema = z.object({
	date: z.string().regex(DATE_PATTERN),
});
export type TOperatorDateQuery = z.infer<typeof operatorDateQuerySchema>;

export const revenueQuerySchema = z.object({
	days: z.coerce.number().int().min(1).max(60).default(14),
});
export type TRevenueQuery = z.infer<typeof revenueQuerySchema>;

export const seedInputSchema = z.object({
	seed: z.number().int().min(1).default(2026),
	pastDays: z.number().int().min(0).max(14).default(7),
	futureDays: z.number().int().min(1).max(14).default(7),
});
export type TSeedInput = z.infer<typeof seedInputSchema>;

export const seatLabelSchema = z.string().regex(SEAT_LABEL_PATTERN);

export const seatBlockInputSchema = z.object({
	blocked: z.boolean(),
});
export type TSeatBlockInput = z.infer<typeof seatBlockInputSchema>;

export const serviceDateSchema = z.string().regex(DATE_PATTERN);

export const routeIdSchema = z.string().regex(ROUTE_ID_PATTERN);

export const admissionTicketIdSchema = z.string().regex(OPAQUE_ID_PATTERN);

export const waitingRoomInputSchema = z.object({
	enabled: z.boolean(),
	ratePerMinute: z
		.number()
		.int()
		.min(ADMISSION_LIMIT.MIN_RATE_PER_MINUTE)
		.max(ADMISSION_LIMIT.MAX_RATE_PER_MINUTE),
	burst: z.number().int().min(ADMISSION_LIMIT.MIN_BURST).max(ADMISSION_LIMIT.MAX_BURST),
});
export type TWaitingRoomInput = z.infer<typeof waitingRoomInputSchema>;

export const surgeInputSchema = z.object({
	arrivals: z.number().int().min(1).max(ADMISSION_LIMIT.MAX_SURGE),
});
export type TSurgeInput = z.infer<typeof surgeInputSchema>;
