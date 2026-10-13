import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";
import type { TCountdown } from "../_hooks/use-countdown";

type THoldCountdownProps = {
	countdown: TCountdown;
};

export const HoldCountdown: FC<THoldCountdownProps> = (props): ReactElement => {
	const countdown = props.countdown;
	return (
		<div
			className={`sticky top-16 z-20 -mx-4 border-b px-4 py-2.5 backdrop-blur ${
				countdown.urgent ? "border-danger/30 bg-danger-soft/95" : "border-primary-line bg-primary-soft/95"
			}`}
		>
			<div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
				<span
					className={`flex items-center gap-2 text-sm font-semibold ${countdown.urgent ? "text-danger" : "text-primary"}`}
				>
					<Icon name={ICON.CLOCK} />
					{countdown.urgent ? CHECKOUT_MESSAGE.HOLD_URGENT : CHECKOUT_MESSAGE.HOLD_BANNER}
				</span>
				<span
					role="timer"
					aria-live="off"
					className={`tabular rounded-chip px-3 py-1 text-base font-extrabold ${
						countdown.urgent ? "bg-danger text-cream" : "bg-primary text-cream"
					}`}
				>
					{countdown.label}
				</span>
			</div>
			<div className="mx-auto mt-2 h-1 max-w-3xl overflow-hidden rounded-full bg-surface">
				<div
					className={`h-full rounded-full ${countdown.urgent ? "bg-danger" : "bg-primary"}`}
					style={{ width: `${Math.round(countdown.progress * 100)}%` }}
				/>
			</div>
			<span className="sr-only" aria-live="polite">
				{countdown.urgent ? CHECKOUT_MESSAGE.HOLD_URGENT : ""}
			</span>
		</div>
	);
};
