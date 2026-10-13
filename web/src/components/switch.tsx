import type { FC, ReactElement } from "react";

type TSwitchProps = {
	checked: boolean;
	label: string;
	onLabel: string;
	offLabel: string;
	disabled?: boolean;
	onChange: () => void;
};

export const Switch: FC<TSwitchProps> = (props): ReactElement => (
	<button
		type="button"
		role="switch"
		aria-checked={props.checked}
		aria-label={props.label}
		disabled={props.disabled}
		onClick={props.onChange}
		className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-chip px-1 disabled:cursor-not-allowed disabled:opacity-60"
	>
		<span
			aria-hidden="true"
			className={`relative inline-flex h-7 w-12 items-center rounded-chip border-2 transition-colors ${
				props.checked ? "border-primary bg-primary" : "border-ink-faint bg-sand"
			}`}
		>
			<span
				className={`inline-block h-5 w-5 rounded-full bg-surface shadow transition-transform ${
					props.checked ? "translate-x-5" : "translate-x-0.5"
				}`}
			/>
		</span>
		<span className="text-sm font-bold text-ink">{props.checked ? props.onLabel : props.offLabel}</span>
	</button>
);
