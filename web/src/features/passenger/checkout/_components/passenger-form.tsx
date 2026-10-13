import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Card } from "../../../../components/card";
import { Field } from "../../../../components/field";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";
import { FORM_FIELD, type TPassengerForm } from "../_hooks/use-passenger-form";

type TPassengerFormProps = {
	form: TPassengerForm;
	seats: readonly string[];
};

export const PassengerForm: FC<TPassengerFormProps> = (props): ReactElement => {
	const form = props.form;
	const firstSeat = A.head(props.seats);
	return (
		<div className="flex flex-col gap-4">
			<Card className="flex flex-col gap-4 p-4">
				<div>
					<h2 className="text-base font-bold text-ink">{CHECKOUT_MESSAGE.CONTACT_TITLE}</h2>
					<p className="text-xs text-ink-muted">{CHECKOUT_MESSAGE.CONTACT_HINT}</p>
				</div>
				<Field
					label={CHECKOUT_MESSAGE.NAME}
					placeholder={CHECKOUT_MESSAGE.NAME_PLACEHOLDER}
					autoComplete="name"
					value={form.name}
					error={form.errors[FORM_FIELD.NAME]}
					onChange={(event) => form.setName(event.target.value)}
				/>
				<Field
					label={CHECKOUT_MESSAGE.PHONE}
					placeholder={CHECKOUT_MESSAGE.PHONE_PLACEHOLDER}
					inputMode="tel"
					autoComplete="tel"
					value={form.phone}
					error={form.errors[FORM_FIELD.PHONE]}
					onChange={(event) => form.setPhone(event.target.value)}
				/>
				<Field
					label={CHECKOUT_MESSAGE.EMAIL}
					placeholder={CHECKOUT_MESSAGE.EMAIL_PLACEHOLDER}
					type="email"
					autoComplete="email"
					value={form.email}
					error={form.errors[FORM_FIELD.EMAIL]}
					onChange={(event) => form.setEmail(event.target.value)}
				/>
			</Card>
			<Card className="flex flex-col gap-4 p-4">
				<h2 className="text-base font-bold text-ink">{CHECKOUT_MESSAGE.PASSENGERS_TITLE}</h2>
				<label className="flex min-h-11 items-center gap-3 text-sm font-medium text-ink">
					<input
						type="checkbox"
						className="h-5 w-5 accent-[var(--color-primary)]"
						checked={form.sameAsContact}
						onChange={(event) => form.setSameAsContact(event.target.checked)}
					/>
					{CHECKOUT_MESSAGE.SAME_AS_CONTACT} ({CHECKOUT_MESSAGE.PASSENGER_FOR_SEAT.toLowerCase()} {firstSeat})
				</label>
				{A.map(props.seats, (seat) => (
					<Field
						key={seat}
						label={`${CHECKOUT_MESSAGE.PASSENGER_FOR_SEAT} ${seat}`}
						placeholder={CHECKOUT_MESSAGE.NAME_PLACEHOLDER}
						value={form.names[seat] ?? ""}
						disabled={form.sameAsContact && seat === firstSeat}
						error={form.errors[seat]}
						onChange={(event) => form.setPassengerName(seat, event.target.value)}
					/>
				))}
			</Card>
		</div>
	);
};
