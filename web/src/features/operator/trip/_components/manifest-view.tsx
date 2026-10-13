import { A } from "@mobily/ts-belt";
import type { TManifest, TManifestEntry } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { match, P } from "ts-pattern";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { ICON, Icon } from "../../../../components/icon";
import { formatMomentNear, formatTime } from "../../../../lib/format";
import { COMMON_MESSAGE } from "../../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../../messages/operator/message";

type TEntryRowProps = {
	entry: TManifestEntry;
	showBoarding: boolean;
	stopAt: number;
};

const EntryRow: FC<TEntryRowProps> = (props): ReactElement => (
	<li className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 rounded-field bg-cream/70 px-3 py-2">
		<span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-primary text-xs font-bold text-cream">
			{props.entry.seat}
		</span>
		<span className="min-w-0">
			<span className="block truncate text-sm font-semibold text-ink">{props.entry.passengerName}</span>
			<span className="block truncate text-xs text-ink-muted">
				<span className="font-mono">{props.entry.bookingCode}</span> {COMMON_MESSAGE.SEPARATOR}{" "}
				{props.entry.phoneMasked} {COMMON_MESSAGE.SEPARATOR}{" "}
				{props.showBoarding ? props.entry.toName : props.entry.fromName}
			</span>
		</span>
		{match({ show: props.showBoarding, boardedAt: props.entry.boardedAt })
			.with({ show: false }, () => null)
			.with({ boardedAt: P.nullish }, () => <Badge>{OPERATOR_MESSAGE.NOT_BOARDED}</Badge>)
			.with({ boardedAt: P.number }, (state) => (
				<Badge tone={BADGE_TONE.SUCCESS}>
					<Icon name={ICON.CHECK} className="h-3.5 w-3.5" />
					{OPERATOR_MESSAGE.BOARDED_AT} {formatMomentNear(state.boardedAt, props.stopAt)}
				</Badge>
			))
			.exhaustive()}
	</li>
);

type TEntryListProps = {
	title: string;
	entries: readonly TManifestEntry[];
	boarding: boolean;
	stopAt: number;
};

const EntryList: FC<TEntryListProps> = (props): ReactElement => (
	<div className="flex flex-col gap-2">
		<h4 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
			{props.title} ({A.length(props.entries)})
		</h4>
		{A.isEmpty(props.entries) ? (
			<p className="text-sm text-ink-faint">{OPERATOR_MESSAGE.NOBODY}</p>
		) : (
			<ul className="flex flex-col gap-1.5">
				{A.map(props.entries, (entry) => (
					<EntryRow key={entry.ticketId} entry={entry} showBoarding={props.boarding} stopAt={props.stopAt} />
				))}
			</ul>
		)}
	</div>
);

type TManifestViewProps = {
	manifest: TManifest;
	stop: number | null;
	onStop: (stop: number | null) => void;
};

const chipClass = (active: boolean): string =>
	`shrink-0 rounded-chip border px-3.5 py-2 text-sm font-semibold ${active ? "border-primary bg-primary text-cream" : "border-line bg-surface text-ink hover:border-primary-line"}`;

export const ManifestView: FC<TManifestViewProps> = (props): ReactElement => (
	<div className="flex flex-col gap-4">
		<div className="relative flex gap-2 overflow-x-auto pb-1">
			<button
				type="button"
				aria-pressed={props.stop === null}
				className={chipClass(props.stop === null)}
				onClick={() => props.onStop(null)}
			>
				{OPERATOR_MESSAGE.ALL_STOPS} ({props.manifest.boarded}/{props.manifest.totalTickets}{" "}
				{OPERATOR_MESSAGE.BOARDED_SHORT})
			</button>
			{A.map(props.manifest.stops, (stop) => (
				<button
					key={stop.seq}
					type="button"
					aria-pressed={props.stop === stop.seq}
					className={chipClass(props.stop === stop.seq)}
					onClick={() => props.onStop(stop.seq)}
				>
					{stop.seq + 1}. {stop.cityName}
				</button>
			))}
		</div>
		<ol className="flex flex-col gap-4">
			{A.map(
				A.filter(props.manifest.stops, (stop) => props.stop === null || stop.seq === props.stop),
				(stop) => (
					<li key={stop.seq} className="rounded-card border border-line bg-surface p-4 shadow-card">
						<header className="mb-3 flex flex-wrap items-center justify-between gap-2">
							<div className="flex items-center gap-3">
								<span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
									{stop.seq + 1}
								</span>
								<div>
									<h3 className="text-base font-bold text-ink">{stop.stopName}</h3>
									<p className="text-xs text-ink-muted">
										{stop.cityName} {COMMON_MESSAGE.SEPARATOR} {formatTime(stop.at)} {COMMON_MESSAGE.WIB}
									</p>
								</div>
							</div>
							<span className="tabular rounded-chip bg-sand px-3 py-1 text-xs font-semibold text-ink">
								{OPERATOR_MESSAGE.ONBOARD_AFTER}: {stop.onboardAfter}
							</span>
						</header>
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
							<EntryList
								title={OPERATOR_MESSAGE.BOARDING}
								entries={stop.boarding}
								boarding
								stopAt={stop.at}
							/>
							<EntryList
								title={OPERATOR_MESSAGE.ALIGHTING}
								entries={stop.alighting}
								boarding={false}
								stopAt={stop.at}
							/>
						</div>
					</li>
				),
			)}
		</ol>
	</div>
);
