import { useState } from "react";
import { useNavigate } from "react-router";
import { wibDate } from "../../../../lib/format";
import { resultsPath } from "../../../../shared/routes";
import { DEFAULT_SEARCH, type TPopularRoute } from "../_constants/popular-routes";

export type TSearchForm = {
	from: string;
	to: string;
	date: string;
	pax: number;
	sameCity: boolean;
	setFrom: (code: string) => void;
	setTo: (code: string) => void;
	setDate: (date: string) => void;
	swap: () => void;
	changePax: (delta: number) => void;
	applyRoute: (route: TPopularRoute) => void;
	submit: () => void;
};

export const useSearchForm = (): TSearchForm => {
	const navigate = useNavigate();
	const [from, setFrom] = useState<string>(DEFAULT_SEARCH.FROM);
	const [to, setTo] = useState<string>(DEFAULT_SEARCH.TO);
	const [date, setDate] = useState<string>(() => wibDate(Date.now()));
	const [pax, setPax] = useState<number>(DEFAULT_SEARCH.PAX);
	const sameCity = from === to;
	return {
		from,
		to,
		date,
		pax,
		sameCity,
		setFrom,
		setTo,
		setDate,
		swap: () => {
			setFrom(to);
			setTo(from);
		},
		changePax: (delta) => setPax((current) => Math.min(DEFAULT_SEARCH.MAX_PAX, Math.max(1, current + delta))),
		applyRoute: (route) => {
			setFrom(route.from);
			setTo(route.to);
		},
		submit: () => {
			if (!sameCity) {
				navigate(resultsPath({ from, to, date, pax }));
			}
		},
	};
};
