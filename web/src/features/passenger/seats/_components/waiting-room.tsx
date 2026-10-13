import { A } from "@mobily/ts-belt";
import type { TAdmission } from "@trayek/contracts";
import type { FC, ReactElement } from "react";
import { BADGE_TONE, Badge } from "../../../../components/badge";
import { Card } from "../../../../components/card";
import { ICON, Icon } from "../../../../components/icon";
import { ADMISSION_MESSAGE } from "../../../../messages/admission/message";
import { formatWait, queueProgress } from "../_hooks/admission-logic";

type TWaitingRoomProps = {
	title: string;
	subtitle: string;
	admission: TAdmission;
	firstPosition: number;
};

const NOTES: readonly string[] = [
	ADMISSION_MESSAGE.NOTE_AUTO,
	ADMISSION_MESSAGE.NOTE_NOT_HELD,
	ADMISSION_MESSAGE.NOTE_WINDOW,
];

const PERCENT = 100;

export const WaitingRoom: FC<TWaitingRoomProps> = (props): ReactElement => {
	const position = props.admission.position;
	const percent = Math.round(queueProgress(position, props.firstPosition) * PERCENT);
	return (
		<section className="flex flex-col gap-4" aria-labelledby="waiting-room-title">
			<header className="flex flex-col gap-1">
				<p className="text-xs text-ink-muted">{props.subtitle}</p>
				<h1 className="text-xl font-extrabold text-ink">{props.title}</h1>
			</header>
			<div className="flex flex-col items-center gap-3 rounded-panel bg-primary px-5 py-6 text-center text-cream shadow-card">
				<Badge tone={BADGE_TONE.CTA}>
					<Icon name={ICON.USERS} className="h-3.5 w-3.5" />
					{ADMISSION_MESSAGE.BADGE}
				</Badge>
				<h2 id="waiting-room-title" className="max-w-sm text-lg font-extrabold leading-snug">
					{ADMISSION_MESSAGE.HEADLINE}
				</h2>
				<p className="max-w-sm text-sm text-cream/85">{ADMISSION_MESSAGE.BODY}</p>
			</div>
			<Card className="flex flex-col gap-4 p-5">
				<div className="flex items-end justify-between gap-4">
					<div aria-live="polite">
						<p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
							{ADMISSION_MESSAGE.POSITION}
						</p>
						<p className="tabular text-5xl font-extrabold leading-none text-primary">{position}</p>
						<p className="tabular mt-1 text-xs text-ink-muted">
							{Math.max(0, position - 1)} {ADMISSION_MESSAGE.AHEAD_SUFFIX}
						</p>
					</div>
					<div className="text-right">
						<p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
							{ADMISSION_MESSAGE.ETA}
						</p>
						<p className="tabular text-lg font-extrabold text-ink">
							{formatWait(props.admission.estimatedWaitSeconds)}
						</p>
					</div>
				</div>
				<div
					role="progressbar"
					aria-label={ADMISSION_MESSAGE.PROGRESS}
					aria-valuemin={0}
					aria-valuemax={PERCENT}
					aria-valuenow={percent}
					className="h-3 w-full overflow-hidden rounded-chip bg-sand"
				>
					<div
						className="h-full rounded-chip bg-cta transition-[width] duration-700"
						style={{ width: `${percent}%` }}
					/>
				</div>
				<p className="flex items-center gap-1.5 text-xs text-ink-muted">
					<Icon name={ICON.REFRESH} className="h-3.5 w-3.5" />
					{ADMISSION_MESSAGE.UPDATED}
				</p>
			</Card>
			<ul className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
				{A.map(NOTES, (note) => (
					<li key={note} className="flex items-start gap-2 text-sm text-ink">
						<Icon name={ICON.CHECK} className="mt-0.5 h-4 w-4 shrink-0 text-success" />
						{note}
					</li>
				))}
			</ul>
		</section>
	);
};
