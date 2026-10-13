import type { TCity } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../../../components/button";
import { Card } from "../../../../components/card";
import { ICON, Icon } from "../../../../components/icon";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";
import type { TDateOption } from "../_hooks/use-date-options";
import type { TSearchForm } from "../_hooks/use-search-form";
import { CitySelect } from "./city-select";
import { DateStrip } from "./date-strip";
import { PaxStepper } from "./pax-stepper";

type TSearchFormProps = {
	form: TSearchForm;
	cities: readonly TCity[];
	dates: readonly TDateOption[];
};

export const SearchForm: FC<TSearchFormProps> = (props): ReactElement => (
	<Card className="p-4 sm:p-6">
		<form
			className="flex flex-col gap-5"
			onSubmit={(event) => {
				event.preventDefault();
				props.form.submit();
			}}
		>
			<div className="flex items-end gap-2">
				<CitySelect
					label={SEARCH_MESSAGE.FROM}
					value={props.form.from}
					cities={props.cities}
					onChange={props.form.setFrom}
				/>
				<button
					type="button"
					onClick={props.form.swap}
					aria-label={SEARCH_MESSAGE.SWAP}
					className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary-line bg-surface text-primary hover:bg-primary-soft"
				>
					<Icon name={ICON.SWAP} />
				</button>
				<CitySelect
					label={SEARCH_MESSAGE.TO}
					value={props.form.to}
					cities={props.cities}
					onChange={props.form.setTo}
				/>
			</div>
			{props.form.sameCity ? (
				<p className="text-sm font-medium text-danger">{SEARCH_MESSAGE.SAME_CITY}</p>
			) : null}
			<DateStrip
				label={SEARCH_MESSAGE.DATE}
				options={props.dates}
				value={props.form.date}
				onChange={props.form.setDate}
			/>
			<PaxStepper value={props.form.pax} onChange={props.form.changePax} />
			<Button
				type="submit"
				variant={BUTTON_VARIANT.CTA}
				size={BUTTON_SIZE.LG}
				block
				disabled={props.form.sameCity}
			>
				<Icon name={ICON.BUS} />
				{SEARCH_MESSAGE.SUBMIT}
			</Button>
		</form>
	</Card>
);
