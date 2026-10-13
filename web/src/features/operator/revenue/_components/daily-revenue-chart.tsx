import { A } from "@mobily/ts-belt";
import type { TRevenueDay } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { formatRupiah, LOCALE, TIME_ZONE, wibDateToEpoch } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";

const CHART_HEIGHT = 180;
const MILLION = 1_000_000;

const dayLabel = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: "numeric", month: "short" });

const compactRupiah = (amount: number): string =>
	amount >= MILLION
		? `${(amount / MILLION).toFixed(1).replace(".", ",")} ${OPERATOR_MESSAGE.MILLION_SUFFIX}`
		: formatRupiah(amount);

type TDailyRevenueChartProps = {
	days: readonly TRevenueDay[];
};

export const DailyRevenueChart: FC<TDailyRevenueChartProps> = (props): ReactElement => {
	const peak = Math.max(
		1,
		A.reduce(props.days, 0, (max, day) => Math.max(max, day.revenue)),
	);
	return (
		<figure className="flex flex-col gap-3">
			<figcaption className="text-sm font-bold text-ink">{OPERATOR_MESSAGE.DAILY_TITLE}</figcaption>
			<div className="flex items-end gap-1.5 sm:gap-2" style={{ height: CHART_HEIGHT }}>
				{A.map(props.days, (day) => {
					const height = Math.max(2, Math.round((day.revenue / peak) * (CHART_HEIGHT - 28)));
					return (
						<div key={day.date} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
							<span className="tabular hidden text-[10px] font-semibold text-ink-muted sm:block">
								{day.revenue === 0 ? "" : compactRupiah(day.revenue)}
							</span>
							<div
								className="w-full max-w-10 rounded-t-[6px] bg-primary transition-colors group-hover:bg-cta"
								style={{ height }}
								title={`${dayLabel.format(wibDateToEpoch(day.date))} ${COMMON_MESSAGE.SEPARATOR} ${formatRupiah(day.revenue)} ${COMMON_MESSAGE.SEPARATOR} ${day.tickets}`}
							/>
						</div>
					);
				})}
			</div>
			<div className="flex gap-1.5 border-t border-line pt-2 sm:gap-2">
				{A.mapWithIndex(props.days, (index, day) => (
					<span key={day.date} className="tabular min-w-0 flex-1 text-center text-[10px] text-ink-muted">
						{index % 2 === 0 ? dayLabel.format(wibDateToEpoch(day.date)) : ""}
					</span>
				))}
			</div>
		</figure>
	);
};
