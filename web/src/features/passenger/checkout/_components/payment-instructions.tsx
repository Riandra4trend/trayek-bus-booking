import { PAYMENT_METHOD, type TPayment } from "@trayek/contracts";
import { QRCodeSVG } from "qrcode.react";
import type { FC, ReactElement } from "react";
import { Card } from "../../../../components/card";
import { Spinner } from "../../../../components/spinner";
import { formatRupiah, formatTime, groupDigits } from "../../../../lib/format";
import { CHECKOUT_MESSAGE, PAYMENT_METHOD_LABEL } from "../../../../messages/checkout/message";
import { COMMON_MESSAGE } from "../../../../messages/common/message";

const VA_GROUP = 4;
const QR_SIZE = 184;

type TPaymentInstructionsProps = {
	payment: TPayment;
};

export const PaymentInstructions: FC<TPaymentInstructionsProps> = (props): ReactElement => {
	const payment = props.payment;
	return (
		<Card className="flex flex-col items-center gap-4 p-5 text-center">
			<div>
				<p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
					{PAYMENT_METHOD_LABEL[payment.method]}
				</p>
				<p className="tabular mt-1 text-3xl font-extrabold text-ink">{formatRupiah(payment.amount)}</p>
				<p className="mt-1 text-xs text-ink-muted">
					{CHECKOUT_MESSAGE.PAY_BEFORE} {formatTime(payment.expiresAt)} {COMMON_MESSAGE.WIB}
				</p>
			</div>
			{payment.method === PAYMENT_METHOD.QRIS ? (
				<>
					<div className="rounded-card border-2 border-primary-line bg-surface p-3">
						<QRCodeSVG
							value={payment.qrisPayload ?? payment.id}
							size={QR_SIZE}
							fgColor="var(--color-ink)"
							bgColor="var(--color-surface)"
							level="M"
						/>
					</div>
					<p className="max-w-xs text-sm text-ink-muted">{CHECKOUT_MESSAGE.QRIS_HINT}</p>
				</>
			) : (
				<div className="flex w-full flex-col gap-2 rounded-card bg-primary-soft p-4">
					<p className="text-xs font-semibold text-primary">
						{CHECKOUT_MESSAGE.VA_NUMBER} {COMMON_MESSAGE.SEPARATOR} {payment.bankName}
					</p>
					<p className="tabular font-mono text-2xl font-extrabold tracking-wider text-ink">
						{groupDigits(payment.vaNumber ?? "", VA_GROUP)}
					</p>
					<p className="text-sm text-ink-muted">{CHECKOUT_MESSAGE.VA_HINT}</p>
				</div>
			)}
			<div className="flex flex-col items-center gap-1 border-t border-dashed border-line pt-3">
				<Spinner label={CHECKOUT_MESSAGE.WAITING} />
				<p className="text-xs text-ink-muted">{CHECKOUT_MESSAGE.WAITING_HINT}</p>
			</div>
		</Card>
	);
};
