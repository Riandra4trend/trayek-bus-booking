import { A, D } from "@mobily/ts-belt";
import { PAYMENT_METHOD, type TPaymentMethod } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon";
import {
	CHECKOUT_MESSAGE,
	PAYMENT_METHOD_HINT,
	PAYMENT_METHOD_LABEL,
} from "../../../../messages/checkout/message";

type TPaymentMethodsProps = {
	disabled: boolean;
	onChoose: (method: TPaymentMethod) => void;
};

const METHODS: readonly TPaymentMethod[] = D.values(PAYMENT_METHOD);

export const PaymentMethods: FC<TPaymentMethodsProps> = (props): ReactElement => (
	<section className="flex flex-col gap-3">
		<h2 className="text-base font-bold text-ink">{CHECKOUT_MESSAGE.CHOOSE_METHOD}</h2>
		{A.map(METHODS, (method) => (
			<button
				key={method}
				type="button"
				disabled={props.disabled}
				onClick={() => props.onChoose(method)}
				className="flex min-h-16 items-center gap-4 rounded-card border border-line bg-surface p-4 text-left shadow-card transition-colors hover:border-primary disabled:opacity-60"
			>
				<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-field bg-primary-soft text-primary">
					<Icon name={method === PAYMENT_METHOD.QRIS ? ICON.QR : ICON.BANK} />
				</span>
				<span className="flex-1">
					<span className="block text-base font-bold text-ink">{PAYMENT_METHOD_LABEL[method]}</span>
					<span className="block text-xs text-ink-muted">{PAYMENT_METHOD_HINT[method]}</span>
				</span>
				<Icon name={ICON.CHEVRON_RIGHT} className="h-5 w-5 text-ink-faint" />
			</button>
		))}
	</section>
);
