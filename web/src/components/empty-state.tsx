import type { FC, ReactElement, ReactNode } from "react";
import { ICON, Icon, type TIconName } from "./icon";

type TEmptyStateProps = {
	icon?: TIconName;
	title: string;
	body?: string;
	action?: ReactNode;
};

export const EmptyState: FC<TEmptyStateProps> = (props): ReactElement => (
	<div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
		<span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
			<Icon name={props.icon ?? ICON.BUS} className="h-6 w-6" />
		</span>
		<h3 className="text-base font-bold text-ink">{props.title}</h3>
		{props.body === undefined ? null : <p className="max-w-sm text-sm text-ink-muted">{props.body}</p>}
		{props.action ?? null}
	</div>
);
