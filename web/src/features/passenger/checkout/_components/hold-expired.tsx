import type { TBooking } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { BUTTON_SIZE, BUTTON_VARIANT, buttonClass } from "../../../../components/button";
import { EmptyState } from "../../../../components/empty-state";
import { ICON } from "../../../../components/icon";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";
import { tripPath } from "../../../../shared/routes";

type THoldExpiredProps = {
	booking: TBooking;
};

export const HoldExpired: FC<THoldExpiredProps> = (props): ReactElement => (
	<EmptyState
		icon={ICON.CLOCK}
		title={CHECKOUT_MESSAGE.HOLD_EXPIRED_TITLE}
		body={CHECKOUT_MESSAGE.HOLD_EXPIRED_BODY}
		action={
			<Link
				to={tripPath(
					props.booking.tripId,
					props.booking.from.seq,
					props.booking.to.seq,
					props.booking.seats.length,
				)}
				className={buttonClass(BUTTON_VARIANT.CTA, BUTTON_SIZE.MD, false)}
			>
				{CHECKOUT_MESSAGE.CHOOSE_AGAIN}
			</Link>
		}
	/>
);
