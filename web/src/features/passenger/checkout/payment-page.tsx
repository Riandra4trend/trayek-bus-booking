import type { TBooking, TPayment } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_VARIANT, Button } from "../../../components/button";
import { EmptyState } from "../../../components/empty-state";
import { ICON } from "../../../components/icon";
import { InlineError } from "../../../components/inline-error";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { CHECKOUT_MESSAGE } from "../../../messages/checkout/message";
import { BookingSummary } from "./_components/booking-summary";
import { DemoPaymentPanel } from "./_components/demo-payment-panel";
import { HoldCountdown } from "./_components/hold-countdown";
import { HoldExpired } from "./_components/hold-expired";
import { PaymentInstructions } from "./_components/payment-instructions";
import { PaymentMethods } from "./_components/payment-methods";
import { useBooking, useBookingCode } from "./_hooks/use-booking";
import { PAYMENT_VIEW, type TPaymentFlow, usePaymentFlow } from "./_hooks/use-checkout-flow";

type TAwaitingPaymentProps = {
	flow: TPaymentFlow;
	payment: TPayment;
};

const AwaitingPayment: FC<TAwaitingPaymentProps> = (props): ReactElement => (
	<>
		<PaymentInstructions payment={props.payment} />
		<DemoPaymentPanel
			pending={props.flow.simulate.isPending}
			onSimulate={(outcome) => props.flow.simulate.mutate({ paymentId: props.payment.id, outcome })}
		/>
		<Button variant={BUTTON_VARIANT.GHOST} onClick={props.flow.changeMethod}>
			{CHECKOUT_MESSAGE.CHANGE_METHOD}
		</Button>
	</>
);

type TPaymentStepProps = {
	booking: TBooking;
};

const PaymentStep: FC<TPaymentStepProps> = (props): ReactElement => {
	const flow = usePaymentFlow(props.booking);
	return match(flow.view)
		.with(PAYMENT_VIEW.REFUND, () => (
			<div className="pt-5">
				<EmptyState
					icon={ICON.BANK}
					title={CHECKOUT_MESSAGE.REFUND_TITLE}
					body={CHECKOUT_MESSAGE.REFUND_BODY}
				/>
			</div>
		))
		.with(PAYMENT_VIEW.EXPIRED, () => (
			<div className="pt-5">
				<HoldExpired booking={props.booking} />
			</div>
		))
		.with(PAYMENT_VIEW.AWAITING, PAYMENT_VIEW.CHOOSE, (view) => (
			<div className="flex flex-col gap-4">
				<HoldCountdown countdown={flow.countdown} />
				<h1 className="text-xl font-extrabold text-ink">{CHECKOUT_MESSAGE.PAYMENT_TITLE}</h1>
				<BookingSummary booking={props.booking} />
				{flow.failed ? (
					<p className="rounded-field bg-warning-soft px-3 py-2 text-sm text-warning">
						{CHECKOUT_MESSAGE.PAYMENT_FAILED}
					</p>
				) : null}
				{flow.start.error === null ? null : <InlineError error={flow.start.error} />}
				{flow.simulate.error === null ? null : <InlineError error={flow.simulate.error} />}
				{view === PAYMENT_VIEW.AWAITING && flow.payment !== null ? (
					<AwaitingPayment flow={flow} payment={flow.payment} />
				) : (
					<PaymentMethods disabled={flow.start.isPending} onChoose={flow.choose} />
				)}
			</div>
		))
		.exhaustive();
};

export const PaymentPage: FC = (): ReactElement => {
	const code = useBookingCode();
	const booking = useBooking(code, true);
	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pb-10">
			<QueryView query={booking} loading={<Skeleton className="mt-5 h-96 w-full rounded-card" />}>
				{(data) => <PaymentStep booking={data} />}
			</QueryView>
		</div>
	);
};
