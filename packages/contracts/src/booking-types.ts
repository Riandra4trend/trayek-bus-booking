import type { TTripStop } from "./catalogue-types";
import type { TSeatConflict } from "./errors";
import type {
	TBookingStatus,
	TConfirmOutcome,
	TFareRule,
	TPaymentMethod,
	TPaymentStatus,
	TSalesChannel,
	TVehicleClass,
} from "./keys";

export type TPassenger = {
	seat: string;
	name: string;
};

export type TContact = {
	name: string;
	phone: string;
	email: string | null;
};

export type TPayment = {
	id: string;
	method: TPaymentMethod;
	status: TPaymentStatus;
	amount: number;
	expiresAt: number;
	qrisPayload: string | null;
	vaNumber: string | null;
	bankName: string | null;
	paidAt: number | null;
};

export type TBooking = {
	code: string;
	status: TBookingStatus;
	tripId: string;
	routeName: string;
	vehicleClass: TVehicleClass;
	vehicleCode: string;
	from: TTripStop;
	to: TTripStop;
	seats: readonly string[];
	amount: number;
	fareRule: TFareRule;
	expiresAt: number;
	createdAt: number;
	confirmedAt: number | null;
	contact: TContact | null;
	passengers: readonly TPassenger[];
	payment: TPayment | null;
	channel: TSalesChannel;
};

export type THoldCreated = {
	booking: TBooking;
	accessToken: string;
};

export type TTicket = {
	id: string;
	bookingCode: string;
	seat: string;
	passengerName: string;
	tripId: string;
	routeName: string;
	vehicleCode: string;
	from: TTripStop;
	to: TTripStop;
	token: string;
	boardedAt: number | null;
};

export type TTicketsResponse = {
	booking: TBooking;
	tickets: readonly TTicket[];
};

export type TWebhookAck = {
	received: boolean;
	duplicate: boolean;
	applied: boolean;
	paymentStatus: TPaymentStatus | null;
	outcome: TConfirmOutcome | null;
	reason: string | null;
};

export type THoldConflictDetails = {
	conflicts: readonly TSeatConflict[];
};
