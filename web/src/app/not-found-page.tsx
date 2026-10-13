import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { BUTTON_SIZE, BUTTON_VARIANT, buttonClass } from "../components/button";
import { EmptyState } from "../components/empty-state";
import { ICON } from "../components/icon";
import { COMMON_MESSAGE } from "../messages/common/message";
import { APP_ROUTE } from "../shared/routes";

export const NotFoundPage: FC = (): ReactElement => (
	<main className="mx-auto flex min-h-dvh max-w-md items-center px-4">
		<EmptyState
			icon={ICON.ROUTE}
			title={COMMON_MESSAGE.NOT_FOUND_TITLE}
			body={COMMON_MESSAGE.NOT_FOUND_BODY}
			action={
				<Link to={APP_ROUTE.HOME} className={buttonClass(BUTTON_VARIANT.PRIMARY, BUTTON_SIZE.MD, false)}>
					{COMMON_MESSAGE.HOME}
				</Link>
			}
		/>
	</main>
);
