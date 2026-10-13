import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";

type TPaxStepperProps = {
	value: number;
	onChange: (delta: number) => void;
};

const stepClass =
	"flex h-11 w-11 items-center justify-center rounded-full border border-primary-line bg-surface text-primary hover:bg-primary-soft disabled:opacity-40";

export const PaxStepper: FC<TPaxStepperProps> = (props): ReactElement => (
	<div className="flex items-center justify-between gap-3">
		<span className="flex items-center gap-2 text-sm font-semibold text-ink">
			<Icon name={ICON.USERS} className="h-5 w-5 text-primary" />
			{SEARCH_MESSAGE.PASSENGERS}
		</span>
		<span className="flex items-center gap-3">
			<button
				type="button"
				className={stepClass}
				aria-label={SEARCH_MESSAGE.FEWER}
				onClick={() => props.onChange(-1)}
				disabled={props.value <= 1}
			>
				<Icon name={ICON.MINUS} />
			</button>
			<output className="tabular w-16 text-center text-base font-bold" aria-live="polite">
				{props.value} {SEARCH_MESSAGE.PASSENGER_UNIT}
			</output>
			<button
				type="button"
				className={stepClass}
				aria-label={SEARCH_MESSAGE.MORE}
				onClick={() => props.onChange(1)}
			>
				<Icon name={ICON.PLUS} />
			</button>
		</span>
	</div>
);
