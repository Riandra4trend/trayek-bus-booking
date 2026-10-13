import { A } from "@mobily/ts-belt";
import type { TRevenueBreakdown } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { Card } from "../../../../components/card";
import { formatNumber, formatRupiah } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";

type TBreakdownCardProps = {
	title: string;
	items: readonly TRevenueBreakdown[];
	labelOf: (item: TRevenueBreakdown) => string;
};

export const BreakdownCard: FC<TBreakdownCardProps> = (props): ReactElement => {
	const total = Math.max(
		1,
		A.reduce(props.items, 0, (sum, item) => sum + item.revenue),
	);
	return (
		<Card className="flex flex-col gap-3 p-4">
			<h2 className="text-sm font-bold text-ink">{props.title}</h2>
			<ul className="flex flex-col gap-3">
				{A.map(props.items, (item) => {
					const share = Math.round((item.revenue / total) * 100);
					return (
						<li key={item.key} className="flex flex-col gap-1">
							<div className="flex items-baseline justify-between gap-3 text-sm">
								<span className="truncate font-semibold text-ink">{props.labelOf(item)}</span>
								<span className="tabular shrink-0 font-bold text-ink">{formatRupiah(item.revenue)}</span>
							</div>
							<div className="h-2 overflow-hidden rounded-full bg-sand">
								<div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
							</div>
							<p className="tabular text-xs text-ink-muted">
								{share}% {COMMON_MESSAGE.SEPARATOR} {formatNumber(item.tickets)} {OPERATOR_MESSAGE.TICKETS}
							</p>
						</li>
					);
				})}
			</ul>
		</Card>
	);
};
