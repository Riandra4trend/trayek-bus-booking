import { type FC, type ReactElement, useEffect } from "react";
import { useRouteError } from "react-router";
import { ErrorState } from "../components/error-state";
import { LOG_EVENT, logger } from "../lib/logger";

export const RouteErrorPage: FC = (): ReactElement => {
	const error = useRouteError();
	useEffect(() => {
		logger.error(LOG_EVENT.RENDER_ERROR, { error });
	}, [error]);
	return (
		<main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
			<ErrorState error={error} onRetry={() => window.location.reload()} />
		</main>
	);
};
