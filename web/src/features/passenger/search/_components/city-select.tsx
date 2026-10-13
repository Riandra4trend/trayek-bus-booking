import { A } from "@mobily/ts-belt";
import type { TCity } from "@trayek/contracts";
import { type FC, type ReactElement, useId } from "react";
import { ICON, Icon } from "../../../../components/icon";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";

type TCitySelectProps = {
	label: string;
	value: string;
	cities: readonly TCity[];
	onChange: (code: string) => void;
};

export const CitySelect: FC<TCitySelectProps> = (props): ReactElement => {
	const id = useId();
	return (
		<div className="flex min-w-0 flex-1 flex-col gap-1">
			<label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
				{props.label}
			</label>
			<span className="relative flex items-center">
				<Icon name={ICON.PIN} className="pointer-events-none absolute left-3 h-5 w-5 text-primary" />
				<select
					id={id}
					value={props.value}
					onChange={(event) => props.onChange(event.target.value)}
					className="h-12 w-full appearance-none rounded-field border border-line bg-cream/60 pl-10 pr-3 text-base font-semibold text-ink"
				>
					<option value="" disabled>
						{SEARCH_MESSAGE.SELECT_CITY}
					</option>
					{A.map(props.cities, (city) => (
						<option key={city.code} value={city.code}>
							{city.name}
						</option>
					))}
				</select>
			</span>
		</div>
	);
};
