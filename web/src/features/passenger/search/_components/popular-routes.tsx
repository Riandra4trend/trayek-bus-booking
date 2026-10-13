import { A } from "@mobily/ts-belt";
import type { TCity } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon";
import { SEARCH_MESSAGE } from "../../../../messages/search/message";
import { POPULAR_ROUTES, type TPopularRoute } from "../_constants/popular-routes";

type TPopularRoutesProps = {
	cities: readonly TCity[];
	onPick: (route: TPopularRoute) => void;
};

const cityName = (cities: readonly TCity[], code: string): string =>
	A.find(cities, (city) => city.code === code)?.name ?? code;

export const PopularRoutes: FC<TPopularRoutesProps> = (props): ReactElement => (
	<section className="flex flex-col gap-3">
		<div className="flex items-baseline justify-between gap-3">
			<h2 className="text-base font-bold text-ink">{SEARCH_MESSAGE.POPULAR_TITLE}</h2>
			<span className="text-xs text-ink-muted">{SEARCH_MESSAGE.POPULAR_HINT}</span>
		</div>
		<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
			{A.map(POPULAR_ROUTES, (route) => (
				<li key={`${route.from}-${route.to}`}>
					<button
						type="button"
						onClick={() => props.onPick(route)}
						className="flex w-full items-center justify-between rounded-field border border-line bg-surface px-4 py-3 text-left text-sm font-semibold text-ink hover:border-primary-line hover:bg-primary-soft/40"
					>
						<span className="flex items-center gap-2">
							{cityName(props.cities, route.from)}
							<Icon name={ICON.ARROW_RIGHT} className="h-4 w-4 text-primary" />
							{cityName(props.cities, route.to)}
						</span>
						<Icon name={ICON.CHEVRON_RIGHT} className="h-4 w-4 text-ink-faint" />
					</button>
				</li>
			))}
		</ul>
	</section>
);
