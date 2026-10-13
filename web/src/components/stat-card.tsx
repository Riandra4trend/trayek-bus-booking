import type { FC, ReactElement } from "react";
import { Icon, type TIconName } from "./icon";

type TStatCardProps = {
	label: string;
	value: string;
	hint?: string;
	icon: TIconName;
};

export const StatCard: FC<TStatCardProps> = (props): ReactElement => (
	<div className="flex items-start gap-3 rounded-card border border-line bg-surface p-3 shadow-card sm:p-4">
		<span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-field bg-primary-soft text-primary sm:flex">
			<Icon name={props.icon} />
		</span>
		<div className="min-w-0">
			<p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted sm:text-xs">
				{props.label}
			</p>
			<p className="tabular mt-1 text-lg font-extrabold text-ink sm:text-xl">{props.value}</p>
			{props.hint === undefined ? null : <p className="mt-0.5 text-xs text-ink-muted">{props.hint}</p>}
		</div>
	</div>
);
