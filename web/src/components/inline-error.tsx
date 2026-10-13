import type { FC, ReactElement } from "react";
import { errorMessage } from "../lib/error-copy";
import { ICON, Icon } from "./icon";

type TInlineErrorProps = {
	error: unknown;
};

export const InlineError: FC<TInlineErrorProps> = (props): ReactElement => (
	<p
		role="alert"
		className="flex items-start gap-2 rounded-field bg-danger-soft px-3 py-2 text-sm text-danger"
	>
		<Icon name={ICON.ALERT} className="mt-0.5 h-4 w-4 shrink-0" />
		<span>{errorMessage(props.error)}</span>
	</p>
);
