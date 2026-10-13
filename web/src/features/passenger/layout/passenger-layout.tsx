import type { FC, ReactElement } from "react";
import { Link, Outlet } from "react-router";
import { Brand } from "../../../components/brand";
import { ICON, Icon } from "../../../components/icon";
import { COMMON_MESSAGE } from "../../../messages/common/message";
import { APP_ROUTE } from "../../../shared/routes";

export const PassengerLayout: FC = (): ReactElement => (
	<div className="flex min-h-dvh flex-col">
		<header className="sticky top-0 z-30 border-b border-line/70 bg-cream/95 backdrop-blur">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
				<Link to={APP_ROUTE.HOME} aria-label={COMMON_MESSAGE.BRAND}>
					<Brand />
				</Link>
				<Link
					to={APP_ROUTE.OPERATOR}
					className="inline-flex items-center gap-1.5 rounded-chip border border-primary-line bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft"
				>
					<Icon name={ICON.CHART} className="h-4 w-4" />
					{COMMON_MESSAGE.OPERATOR_CONSOLE}
				</Link>
			</div>
		</header>
		<main className="flex-1">
			<Outlet />
		</main>
		<footer className="border-t border-line/70 px-4 py-6 text-center text-xs text-ink-muted">
			<p>{COMMON_MESSAGE.FOOTER_NOTE}</p>
			<p className="mt-1">
				{COMMON_MESSAGE.VERSION_PREFIX} {__APP_VERSION__}
			</p>
		</footer>
	</div>
);
