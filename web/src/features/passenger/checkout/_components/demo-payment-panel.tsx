import { SIMULATED_OUTCOME, type TSimulatedOutcome } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { BUTTON_VARIANT, Button } from "../../../../components/button";
import { ICON, Icon } from "../../../../components/icon";
import { CHECKOUT_MESSAGE } from "../../../../messages/checkout/message";
import { COMMON_MESSAGE } from "../../../../messages/common/message";

type TDemoPaymentPanelProps = {
	pending: boolean;
	onSimulate: (outcome: TSimulatedOutcome) => void;
};

export const DemoPaymentPanel: FC<TDemoPaymentPanelProps> = (props): ReactElement => (
	<section className="flex flex-col gap-3 rounded-card border border-dashed border-primary-line bg-surface/70 p-4">
		<div className="flex items-center justify-between gap-2">
			<h3 className="flex items-center gap-2 text-sm font-bold text-ink">
				<Icon name={ICON.SHIELD} className="h-4 w-4 text-primary" />
				{CHECKOUT_MESSAGE.DEMO_TITLE}
			</h3>
			<Badge tone={BADGE_TONE.PRIMARY}>{COMMON_MESSAGE.DEMO_BADGE}</Badge>
		</div>
		<p className="text-xs text-ink-muted">{CHECKOUT_MESSAGE.DEMO_BODY}</p>
		<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
			<Button
				variant={BUTTON_VARIANT.PRIMARY}
				disabled={props.pending}
				onClick={() => props.onSimulate(SIMULATED_OUTCOME.PAID)}
			>
				<Icon name={ICON.CHECK} className="h-4 w-4" />
				{CHECKOUT_MESSAGE.DEMO_PAY}
			</Button>
			<Button
				variant={BUTTON_VARIANT.SECONDARY}
				disabled={props.pending}
				onClick={() => props.onSimulate(SIMULATED_OUTCOME.FAILED)}
			>
				<Icon name={ICON.CLOSE} className="h-4 w-4" />
				{CHECKOUT_MESSAGE.DEMO_FAIL}
			</Button>
		</div>
	</section>
);
