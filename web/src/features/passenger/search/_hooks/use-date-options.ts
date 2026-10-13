import { A } from "@mobily/ts-belt";
import { useMemo } from "react";
import { match } from "ts-pattern";
import { addDaysToDate, formatDay, wibDate, wibDateToEpoch } from "../../../../lib/format";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";
import { DEFAULT_SEARCH } from "../_constants/popular-routes";

export type TDateOption = {
	date: string;
	label: string;
};

export const dateOptions = (today: string, count: number): readonly TDateOption[] =>
	A.makeWithIndex(count, (offset) => {
		const date = addDaysToDate(today, offset);
		const label = match(offset)
			.with(0, () => SEARCH_MESSAGE.TODAY)
			.with(1, () => SEARCH_MESSAGE.TOMORROW)
			.otherwise(() => formatDay(wibDateToEpoch(date)));
		return { date, label };
	});

export const useDateOptions = (): readonly TDateOption[] =>
	useMemo(() => dateOptions(wibDate(Date.now()), DEFAULT_SEARCH.DATE_OPTIONS), []);
