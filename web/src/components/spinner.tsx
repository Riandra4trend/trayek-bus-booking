import type { FC, ReactElement } from "react";
import { COMMON_MESSAGE } from "../messages/common/message";

type TSpinnerProps = {
	label?: string;
};

export const Spinner: FC<TSpinnerProps> = (props): ReactElement => (
	<span role="status" className="inline-flex items-center gap-2 text-sm text-ink-muted">
		<span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-line border-t-primary" />
		<span>{props.label ?? COMMON_MESSAGE.LOADING}</span>
	</span>
);
