import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { BADGE_TONE, Badge } from "../../../components/badge";
import { Brand } from "../../../components/brand";
import { ICON, Icon, type TIconName } from "../../../components/icon";
import { COMMON_MESSAGE } from "../../../messages/common/message";
import { OPERATOR_MESSAGE } from "../../../messages/operator/message";
import { APP_ROUTE } from "../../../shared/routes";

type TNavItem = {
	to: string;
	label: string;
	icon: TIconName;
	end: boolean;
};

const NAV: readonly TNavItem[] = [
	{ to: APP_ROUTE.OPERATOR, label: OPERATOR_MESSAGE.NAV_TRIPS, icon: ICON.BUS, end: true },
	{ to: APP_ROUTE.OPERATOR_CHECK_IN, label: OPERATOR_MESSAGE.NAV_CHECK_IN, icon: ICON.SCAN, end: false },
	{ to: APP_ROUTE.OPERATOR_REVENUE, label: OPERATOR_MESSAGE.NAV_REVENUE, icon: ICON.CHART, end: false },
	{
		to: APP_ROUTE.OPERATOR_WAITING_ROOMS,
		label: OPERATOR_MESSAGE.NAV_WAITING_ROOMS,
		icon: ICON.HOURGLASS,
		end: false,
	},
];

const navClass = (active: boolean): string =>
	`flex items-center gap-3 rounded-field px-3 py-2.5 text-sm font-semibold transition-colors ${
		active ? "bg-cream text-primary" : "text-cream/85 hover:bg-primary-strong hover:text-cream"
	}`;

const mobileNavClass = (active: boolean): string =>
	`flex min-h-10 items-center justify-center gap-1.5 rounded-field px-2 py-2 text-xs font-semibold sm:flex-1 ${
		active ? "bg-primary text-cream" : "text-primary"
	}`;

export const OperatorLayout: FC = (): ReactElement => (
	<div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[15rem_1fr]">
		<aside className="hidden flex-col justify-between bg-primary px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh">
			<div className="flex flex-col gap-8">
				<Brand inverted subtitle={OPERATOR_MESSAGE.CONSOLE} />
				<nav className="flex flex-col gap-1">
					{A.map(NAV, (item) => (
						<NavLink
							key={item.to}
							to={item.to}
							end={item.end}
							className={({ isActive }) => navClass(isActive)}
						>
							<Icon name={item.icon} />
							{item.label}
						</NavLink>
					))}
				</nav>
			</div>
			<div className="flex flex-col gap-3 rounded-card bg-primary-strong p-3 text-cream">
				<p className="text-sm font-bold">{OPERATOR_MESSAGE.OPERATOR_NAME}</p>
				<Badge tone={BADGE_TONE.CTA} className="w-fit">
					{COMMON_MESSAGE.SYNTHETIC_DATA}
				</Badge>
				<Link
					to={APP_ROUTE.HOME}
					className="text-xs font-semibold text-cream/85 underline-offset-2 hover:underline"
				>
					{OPERATOR_MESSAGE.VIEW_AS_PASSENGER}
				</Link>
				<p className="text-[11px] text-cream/60">
					{COMMON_MESSAGE.VERSION_PREFIX} {__APP_VERSION__}
				</p>
			</div>
		</aside>
		<div className="flex min-w-0 flex-col">
			<header className="sticky top-0 z-30 flex flex-col gap-3 border-b border-line bg-cream/95 px-4 py-3 backdrop-blur lg:hidden">
				<div className="flex items-center justify-between">
					<Brand subtitle={OPERATOR_MESSAGE.CONSOLE} />
					<Badge tone={BADGE_TONE.CTA}>{COMMON_MESSAGE.DEMO_BADGE}</Badge>
				</div>
				<nav className="grid grid-cols-2 gap-1 rounded-card bg-surface p-1 shadow-card sm:flex">
					{A.map(NAV, (item) => (
						<NavLink
							key={item.to}
							to={item.to}
							end={item.end}
							className={({ isActive }) => mobileNavClass(isActive)}
						>
							<Icon name={item.icon} className="h-4 w-4" />
							{item.label}
						</NavLink>
					))}
				</nav>
			</header>
			<main className="mx-auto w-full max-w-[84rem] flex-1 px-4 py-6 lg:px-8">
				<Outlet />
			</main>
		</div>
	</div>
);
