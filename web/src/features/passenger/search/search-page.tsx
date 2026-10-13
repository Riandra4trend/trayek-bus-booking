import type { FC, ReactElement } from "react";
import { QueryView } from "../../../components/query-view";
import { Skeleton } from "../../../components/skeleton";
import { SEARCH_MESSAGE } from "../../../messages/search/message";
import { PopularRoutes } from "./_components/popular-routes";
import { SearchForm } from "./_components/search-form";
import { TrustRow } from "./_components/trust-row";
import { useCities } from "./_hooks/use-cities";
import { useDateOptions } from "./_hooks/use-date-options";
import { useSearchForm } from "./_hooks/use-search-form";

const FormSkeleton: FC = (): ReactElement => (
	<div className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
		<Skeleton className="h-12 w-full" />
		<Skeleton className="h-10 w-full" />
		<Skeleton className="h-12 w-full" />
	</div>
);

export const SearchPage: FC = (): ReactElement => {
	const cities = useCities();
	const form = useSearchForm();
	const dates = useDateOptions();
	return (
		<div className="pb-10">
			<section className="bg-primary px-4 pb-24 pt-8 text-cream sm:pb-28 sm:pt-12">
				<div className="mx-auto max-w-3xl">
					<h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-4xl">
						{SEARCH_MESSAGE.HERO_TITLE}
					</h1>
					<p className="mt-3 max-w-xl text-sm text-cream/85 sm:text-base">{SEARCH_MESSAGE.HERO_BODY}</p>
				</div>
			</section>
			<div className="mx-auto -mt-16 flex max-w-3xl flex-col gap-8 px-4 sm:-mt-20">
				<QueryView query={cities} loading={<FormSkeleton />}>
					{(data) => (
						<>
							<SearchForm form={form} cities={data} dates={dates} />
							<TrustRow />
							<PopularRoutes cities={data} onPick={form.applyRoute} />
						</>
					)}
				</QueryView>
			</div>
		</div>
	);
};
