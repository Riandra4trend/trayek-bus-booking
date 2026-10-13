import type { FC, ReactElement } from "react";
import { COMMON_MESSAGE } from "../messages/common/message";

type TBrandProps = {
	inverted?: boolean;
	subtitle?: string;
};

export const Brand: FC<TBrandProps> = (props): ReactElement => (
	<span className="inline-flex items-center gap-2.5">
		<svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
			<rect
				width="64"
				height="64"
				rx="16"
				className={props.inverted === true ? "fill-cream" : "fill-primary"}
			/>
			<path
				d="M14 42c8-15 20-22 36-22"
				className={props.inverted === true ? "stroke-primary" : "stroke-cream"}
				strokeWidth="5"
				fill="none"
				strokeLinecap="round"
			/>
			<circle cx="14" cy="43" r="6" className="fill-cta" />
			<circle cx="50" cy="20" r="6" className={props.inverted === true ? "fill-primary" : "fill-cream"} />
		</svg>
		<span className="flex flex-col leading-tight">
			<span
				className={`text-lg font-extrabold tracking-tight ${props.inverted === true ? "text-cream" : "text-primary"}`}
			>
				{COMMON_MESSAGE.BRAND}
			</span>
			<span
				className={`text-[11px] font-medium ${props.inverted === true ? "text-cream/75" : "text-ink-muted"}`}
			>
				{props.subtitle ?? COMMON_MESSAGE.BRAND_TAGLINE}
			</span>
		</span>
	</span>
);
