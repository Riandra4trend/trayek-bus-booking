import type { FC, ReactElement, ReactNode } from "react";
import { match } from "ts-pattern";

export const BADGE_TONE = {
	NEUTRAL: "neutral",
	PRIMARY: "primary",
	SUCCESS: "success",
	WARNING: "warning",
	DANGER: "danger",
	CTA: "cta",
} as const;
export type TBadgeTone = (typeof BADGE_TONE)[keyof typeof BADGE_TONE];

type TBadgeProps = {
	tone?: TBadgeTone;
	children: ReactNode;
	className?: string;
};

const toneClass = (tone: TBadgeTone): string =>
	match(tone)
		.with(BADGE_TONE.NEUTRAL, () => "bg-sand text-ink")
		.with(BADGE_TONE.PRIMARY, () => "bg-primary-soft text-primary")
		.with(BADGE_TONE.SUCCESS, () => "bg-success-soft text-success")
		.with(BADGE_TONE.WARNING, () => "bg-warning-soft text-warning")
		.with(BADGE_TONE.DANGER, () => "bg-danger-soft text-danger")
		.with(BADGE_TONE.CTA, () => "bg-cta-soft text-ink")
		.exhaustive();

export const Badge: FC<TBadgeProps> = (props): ReactElement => (
	<span
		className={`inline-flex items-center gap-1 rounded-chip px-2.5 py-0.5 text-xs font-semibold ${toneClass(props.tone ?? BADGE_TONE.NEUTRAL)} ${props.className ?? ""}`}
	>
		{props.children}
	</span>
);
