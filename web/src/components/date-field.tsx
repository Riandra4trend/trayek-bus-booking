import { type FC, type ReactElement, useId } from "react";
import { formatLongDay, wibDateToEpoch } from "../lib/format";
import { ICON, Icon } from "./icon";

type TDateFieldProps = {
	label: string;
	value: string;
	onChange: (date: string) => void;
};

export const DateField: FC<TDateFieldProps> = (props): ReactElement => {
	const id = useId();
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={id} className="text-xs font-semibold text-ink-muted">
				{props.label}
			</label>
			<span className="relative flex h-11 items-center gap-2 rounded-field border border-line bg-surface px-3 text-sm font-semibold text-ink focus-within:shadow-[var(--shadow-focus)]">
				<Icon name={ICON.CALENDAR} className="h-4 w-4 text-primary" />
				<span aria-hidden="true">{formatLongDay(wibDateToEpoch(props.value))}</span>
				<input
					id={id}
					type="date"
					value={props.value}
					onChange={(event) => {
						if (event.target.value.length > 0) {
							props.onChange(event.target.value);
						}
					}}
					onClick={(event) => event.currentTarget.showPicker?.()}
					className="absolute inset-0 cursor-pointer opacity-0"
				/>
			</span>
		</div>
	);
};
