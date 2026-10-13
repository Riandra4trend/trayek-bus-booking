import { A } from "@mobily/ts-belt";
import type { TTripStop } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { formatTime } from "../../../../lib/format";
import { TRIP_MESSAGE } from "../../../../messages/trip/message";

type TSegmentBannerProps = {
	stops: readonly TTripStop[];
	fromSeq: number;
	toSeq: number;
};

const inSegment = (seq: number, fromSeq: number, toSeq: number): boolean => seq >= fromSeq && seq <= toSeq;

export const SegmentBanner: FC<TSegmentBannerProps> = (props): ReactElement => {
	const legCount = A.length(props.stops) - 1;
	return (
		<section className="rounded-card border border-line bg-surface p-4 shadow-card">
			<div className="flex items-center justify-between gap-2">
				<h2 className="text-sm font-bold text-ink">{TRIP_MESSAGE.YOUR_SEGMENT}</h2>
				<span className="rounded-chip bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
					{props.toSeq - props.fromSeq} {TRIP_MESSAGE.LEGS_OF} {legCount} {TRIP_MESSAGE.LEGS_UNIT}
				</span>
			</div>
			<ol className="mt-4 flex items-start">
				{A.map(props.stops, (stop) => {
					const active = inSegment(stop.seq, props.fromSeq, props.toSeq);
					const legActive = stop.seq >= props.fromSeq && stop.seq < props.toSeq;
					const isLast = stop.seq === legCount;
					return (
						<li key={stop.seq} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
							{isLast ? null : (
								<span
									aria-hidden="true"
									className={`absolute left-1/2 top-[7px] h-1 w-full ${legActive ? "bg-primary" : "bg-line"}`}
								/>
							)}
							<span
								aria-hidden="true"
								className={`relative z-10 h-4 w-4 rounded-full border-2 ${active ? "border-primary bg-primary" : "border-sold bg-surface"}`}
							/>
							<span
								title={stop.cityName}
								className={`mt-2 w-full truncate px-0.5 text-[10px] leading-tight sm:text-[11px] ${active ? "font-bold text-ink" : "text-ink-faint"}`}
							>
								{stop.cityName}
							</span>
							<span className="tabular text-[10px] text-ink-faint">{formatTime(stop.at)}</span>
						</li>
					);
				})}
			</ol>
			<p className="mt-3 text-xs text-ink-muted">{TRIP_MESSAGE.SEGMENT_HINT}</p>
		</section>
	);
};
