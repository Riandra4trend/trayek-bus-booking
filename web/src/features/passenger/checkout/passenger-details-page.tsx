import type { TBooking } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../../components/button";
import { ICON, Icon } from "../../../components/icon";
import { InlineError } from "../../../components/inline-error";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { CHECKOUT_MESSAGE } from "../../../messages/checkout/message";
import { BookingSummary } from "./_components/booking-summary";
import { HoldCountdown } from "./_components/hold-countdown";
import { HoldExpired } from "./_components/hold-expired";
import { PassengerForm } from "./_components/passenger-form";
import { useBooking, useBookingCode } from "./_hooks/use-booking";
import { useDetailsFlow } from "./_hooks/use-checkout-flow";

type TDetailsFormProps = {
	booking: TBooking;
};

const DetailsForm: FC<TDetailsFormProps> = (props): ReactElement => {
	const flow = useDetailsFlow(props.booking);
	return flow.expired ? (
		<div className="pt-5">
			<HoldExpired booking={props.booking} />
		</div>
	) : (
		<form
			className="flex flex-col gap-4"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				flow.submit();
			}}
		>
			<HoldCountdown countdown={flow.countdown} />
			<BookingSummary booking={props.booking} />
			<PassengerForm form={flow.form} seats={props.booking.seats} />
			{flow.save.error === null ? null : <InlineError error={flow.save.error} />}
			<Button
				type="submit"
				variant={BUTTON_VARIANT.CTA}
				size={BUTTON_SIZE.LG}
				block
				disabled={flow.save.isPending}
			>
				{flow.save.isPending ? CHECKOUT_MESSAGE.SAVING : CHECKOUT_MESSAGE.CONTINUE_TO_PAYMENT}
				<Icon name={ICON.ARROW_RIGHT} />
			</Button>
		</form>
	);
};

export const PassengerDetailsPage: FC = (): ReactElement => {
	const code = useBookingCode();
	const booking = useBooking(code);
	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-10">
			<QueryView query={booking} loading={<Skeleton className="mt-5 h-96 w-full rounded-card" />}>
				{(data) => <DetailsForm booking={data} />}
			</QueryView>
		</div>
	);
};
