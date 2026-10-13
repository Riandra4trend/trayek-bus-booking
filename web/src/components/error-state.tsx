import type { FC, ReactElement } from "react";
import { errorMessage, errorReference } from "../lib/error-copy";
import { COMMON_MESSAGE } from "../messages/common/message";
import { ERROR_UI } from "../messages/errors/message";
import { BUTTON_VARIANT, Button } from "./button";
import { ICON, Icon } from "./icon";

type TErrorStateProps = {
	error: unknown;
	onRetry?: () => void;
};

export const ErrorState: FC<TErrorStateProps> = (props): ReactElement => {
	const reference = errorReference(props.error);
	return (
		<div
			role="alert"
			className="flex flex-col items-start gap-3 rounded-card border border-danger/30 bg-danger-soft px-5 py-4"
		>
			<div className="flex items-center gap-2 font-bold text-danger">
				<Icon name={ICON.ALERT} />
				<span>{ERROR_UI.TITLE}</span>
			</div>
			<p className="text-sm text-ink">{errorMessage(props.error)}</p>
			{reference === null ? null : (
				<p className="text-xs text-ink-muted">
					{ERROR_UI.REFERENCE}: <span className="font-mono">{reference}</span>
				</p>
			)}
			{props.onRetry === undefined ? null : (
				<Button variant={BUTTON_VARIANT.SECONDARY} onClick={props.onRetry}>
					<Icon name={ICON.REFRESH} className="h-4 w-4" />
					{COMMON_MESSAGE.RETRY}
				</Button>
			)}
		</div>
	);
};
