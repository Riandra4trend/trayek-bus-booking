import { A } from "@mobily/ts-belt";
import type { TBooking } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Card } from "../../../../components/card";
import { ICON, Icon } from "../../../../components/icon";
import { formatDay, formatRupiah, formatTime } from "../../../../lib/format";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";
import { COMMON_MESSAGE, VEHICLE_CLASS_LABEL } from "../../../../messages/common/message";

type TBookingSummaryProps = {
	booking: TBooking;
};

export const BookingSummary: FC<TBookingSummaryProps> = (props): ReactElement => {
	const booking = props.booking;
	return (
		<Card className="p-4">
			<div className="flex items-center justify-between gap-2">
				<h2 className="text-sm font-bold text-ink">{CHECKOUT_MESSAGE.SUMMARY_TITLE}</h2>
				<span className="text-xs text-ink-muted">
					{CHECKOUT_MESSAGE.BOOKING_CODE}{" "}
					<span className="font-mono text-sm font-bold tracking-wider text-ink">{booking.code}</span>
				</span>
			</div>
			<p className="mt-1 text-xs text-ink-muted">
				{booking.routeName} {COMMON_MESSAGE.SEPARATOR} {VEHICLE_CLASS_LABEL[booking.vehicleClass]}{" "}
				{COMMON_MESSAGE.SEPARATOR} {booking.vehicleCode}
			</p>
			<div className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
				<Icon name={ICON.PIN} className="h-5 w-5 text-primary" />
				<p>
					<span className="font-semibold">{booking.from.stopName}</span>
					<span className="block text-xs text-ink-muted">
						{formatDay(booking.from.at)}, {formatTime(booking.from.at)} {COMMON_MESSAGE.WIB}
					</span>
				</p>
				<Icon name={ICON.ARROW_RIGHT} className="h-5 w-5 text-primary" />
				<p>
					<span className="font-semibold">{booking.to.stopName}</span>
					<span className="block text-xs text-ink-muted">
						{formatTime(booking.to.at)} {COMMON_MESSAGE.WIB}
					</span>
				</p>
			</div>
			<div className="mt-3 flex items-end justify-between border-t border-dashed border-line pt-3">
				<p className="text-sm">
					<span className="text-ink-muted">{COMMON_MESSAGE.SEAT}</span>{" "}
					<span className="font-bold">{A.join(booking.seats, COMMON_MESSAGE.LIST_SEPARATOR)}</span>
				</p>
				<p className="tabular text-lg font-extrabold text-primary">{formatRupiah(booking.amount)}</p>
			</div>
		</Card>
	);
};
