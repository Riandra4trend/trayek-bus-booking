import { A, D } from "@mobily/ts-belt";
import { BOOKING_LIMIT, phoneSchema, type TBooking, type TPassengersInput } from "@trayek/contracts";
import { useState } from "react";
import { z } from "zod";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";

export const FORM_FIELD = {
	NAME: "name",
	PHONE: "phone",
	EMAIL: "email",
} as const;

export type TFormErrors = Readonly<Record<string, string>>;

export type TPassengerForm = {
	name: string;
	phone: string;
	email: string;
	names: Readonly<Record<string, string>>;
	sameAsContact: boolean;
	errors: TFormErrors;
	setName: (value: string) => void;
	setPhone: (value: string) => void;
	setEmail: (value: string) => void;
	setPassengerName: (seat: string, value: string) => void;
	setSameAsContact: (value: boolean) => void;
	validate: () => TPassengersInput | null;
};

const validName = (value: string): boolean => value.trim().length >= BOOKING_LIMIT.MIN_NAME_LENGTH;

export const collectErrors = (
	name: string,
	phone: string,
	email: string,
	passengerNames: Readonly<Record<string, string>>,
): TFormErrors => {
	const checks: readonly (readonly [string, boolean, string])[] = [
		[FORM_FIELD.NAME, validName(name), CHECKOUT_MESSAGE.INVALID_NAME],
		[FORM_FIELD.PHONE, phoneSchema.safeParse(phone).success, CHECKOUT_MESSAGE.INVALID_PHONE],
		[
			FORM_FIELD.EMAIL,
			email.trim().length === 0 || z.email().safeParse(email.trim()).success,
			CHECKOUT_MESSAGE.INVALID_EMAIL,
		],
		...A.map(
			D.toPairs(passengerNames),
			([seat, value]) => [seat, validName(value), CHECKOUT_MESSAGE.INVALID_NAME] as const,
		),
	];
	return D.fromPairs(
		A.filterMap(checks, ([field, valid, message]) => (valid ? undefined : ([field, message] as const))),
	);
};

export const usePassengerForm = (booking: TBooking): TPassengerForm => {
	const [name, setName] = useState(booking.contact?.name ?? "");
	const [phone, setPhone] = useState(booking.contact?.phone ?? "");
	const [email, setEmail] = useState(booking.contact?.email ?? "");
	const [sameAsContact, setSameAsContact] = useState(true);
	const [names, setNames] = useState<Record<string, string>>(() =>
		D.fromPairs(
			A.map(
				booking.seats,
				(seat) => [seat, A.find(booking.passengers, (p) => p.seat === seat)?.name ?? ""] as const,
			),
		),
	);
	const [errors, setErrors] = useState<TFormErrors>({});
	const firstSeat = A.head(booking.seats) ?? "";
	const resolvedNames = sameAsContact ? { ...names, [firstSeat]: name } : names;
	return {
		name,
		phone,
		email,
		names: resolvedNames,
		sameAsContact,
		errors,
		setName,
		setPhone,
		setEmail,
		setSameAsContact,
		setPassengerName: (seat, value) => setNames((current) => ({ ...current, [seat]: value })),
		validate: () => {
			const found = collectErrors(name, phone, email, resolvedNames);
			setErrors(found);
			if (!D.isEmpty(found)) {
				return null;
			}
			return {
				contact: {
					name: name.trim(),
					phone: phoneSchema.parse(phone),
					email: email.trim().length > 0 ? email.trim() : null,
				},
				passengers: [...A.map(booking.seats, (seat) => ({ seat, name: (resolvedNames[seat] ?? "").trim() }))],
			};
		},
	};
};
