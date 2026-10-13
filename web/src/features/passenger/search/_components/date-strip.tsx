import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import type { TDateOption } from "../_hooks/use-date-options";

type TDateStripProps = {
	label: string;
	options: readonly TDateOption[];
	value: string;
	onChange: (date: string) => void;
};

export const DateStrip: FC<TDateStripProps> = (props): ReactElement => (
	<fieldset className="flex min-w-0 flex-col gap-1.5">
		<legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
			{props.label}
		</legend>
		<div className="relative -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
			{A.map(props.options, (option) => {
				const active = option.date === props.value;
				return (
					<button
						key={option.date}
						type="button"
						aria-pressed={active}
						onClick={() => props.onChange(option.date)}
						className={`shrink-0 rounded-chip border px-3.5 py-2 text-sm font-semibold transition-colors ${
							active
								? "border-primary bg-primary text-cream"
								: "border-line bg-surface text-ink hover:border-primary-line"
						}`}
					>
						{option.label}
					</button>
				);
			})}
		</div>
	</fieldset>
);
