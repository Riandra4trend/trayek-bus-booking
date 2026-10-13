import type { FC, ReactElement } from "react";

export const ICON = {
	BUS: "bus",
	ARROW_RIGHT: "arrow-right",
	SWAP: "swap",
	CALENDAR: "calendar",
	USERS: "users",
	MINUS: "minus",
	PLUS: "plus",
	CHEVRON_LEFT: "chevron-left",
	CHEVRON_RIGHT: "chevron-right",
	CHECK: "check",
	CLOCK: "clock",
	QR: "qr",
	BANK: "bank",
	TICKET: "ticket",
	PIN: "pin",
	SHIELD: "shield",
	ALERT: "alert",
	CLOSE: "close",
	COPY: "copy",
	CHART: "chart",
	LIST: "list",
	SCAN: "scan",
	LOCK: "lock",
	WHEEL: "wheel",
	ROUTE: "route",
	REFRESH: "refresh",
	HOURGLASS: "hourglass",
} as const;
export type TIconName = (typeof ICON)[keyof typeof ICON];

const PATHS: Record<TIconName, ReactElement> = {
	[ICON.BUS]: (
		<>
			<rect x="4" y="3" width="16" height="15" rx="3" />
			<path d="M4 11h16M8 18v2M16 18v2" />
			<circle cx="8" cy="14.5" r="1" />
			<circle cx="16" cy="14.5" r="1" />
		</>
	),
	[ICON.ARROW_RIGHT]: <path d="M5 12h14M13 6l6 6-6 6" />,
	[ICON.SWAP]: <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />,
	[ICON.CALENDAR]: (
		<>
			<rect x="3.5" y="5" width="17" height="15" rx="2.5" />
			<path d="M3.5 10h17M8 3v4M16 3v4" />
		</>
	),
	[ICON.USERS]: (
		<>
			<circle cx="9" cy="8" r="3.5" />
			<path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.6.8 2.6 2.6 3 5.2" />
		</>
	),
	[ICON.MINUS]: <path d="M5 12h14" />,
	[ICON.PLUS]: <path d="M12 5v14M5 12h14" />,
	[ICON.CHEVRON_LEFT]: <path d="M15 5l-7 7 7 7" />,
	[ICON.CHEVRON_RIGHT]: <path d="M9 5l7 7-7 7" />,
	[ICON.CHECK]: <path d="M4.5 12.5l5 5 10-11" />,
	[ICON.CLOCK]: (
		<>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 7.5V12l3 2" />
		</>
	),
	[ICON.QR]: (
		<>
			<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1" />
			<rect x="14" y="3.5" width="6.5" height="6.5" rx="1" />
			<rect x="3.5" y="14" width="6.5" height="6.5" rx="1" />
			<path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 18.5v2M20.5 14v2" />
		</>
	),
	[ICON.BANK]: <path d="M3 9.5L12 4l9 5.5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18" />,
	[ICON.TICKET]: <path d="M3.5 8a2 2 0 0 0 0 4v4.5h17V12a2 2 0 0 1 0-4V3.5h-17zM14 3.5v13" />,
	[ICON.PIN]: (
		<>
			<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" />
			<circle cx="12" cy="10" r="2.3" />
		</>
	),
	[ICON.SHIELD]: (
		<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6zM8.5 12l2.5 2.5 4.5-5" />
	),
	[ICON.ALERT]: <path d="M12 4l9 16H3zM12 10v4.5M12 17.5v.5" />,
	[ICON.CLOSE]: <path d="M6 6l12 12M18 6L6 18" />,
	[ICON.COPY]: (
		<>
			<rect x="8.5" y="8.5" width="11" height="11" rx="2" />
			<path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
		</>
	),
	[ICON.CHART]: <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />,
	[ICON.LIST]: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.5M4.5 12h.5M4.5 18h.5" />,
	[ICON.SCAN]: (
		<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16" />
	),
	[ICON.LOCK]: (
		<>
			<rect x="5" y="10.5" width="14" height="10" rx="2" />
			<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
		</>
	),
	[ICON.WHEEL]: (
		<>
			<circle cx="12" cy="12" r="8.5" />
			<circle cx="12" cy="12" r="2.5" />
			<path d="M3.8 10.5h5.8M14.4 10.5h5.8M12 14.5v6" />
		</>
	),
	[ICON.ROUTE]: (
		<>
			<circle cx="6" cy="18" r="2.5" />
			<circle cx="18" cy="6" r="2.5" />
			<path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
		</>
	),
	[ICON.REFRESH]: <path d="M20 11a8 8 0 0 0-14.5-4.5M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5M20 20v-4h-4" />,
	[ICON.HOURGLASS]: (
		<path d="M6.5 3h11M6.5 21h11M8 3v3.5c0 2 4 3.5 4 5.5s-4 3.5-4 5.5V21M16 3v3.5c0 2-4 3.5-4 5.5s4 3.5 4 5.5V21" />
	),
};

type TIconProps = {
	name: TIconName;
	className?: string;
	label?: string;
};

export const Icon: FC<TIconProps> = (props): ReactElement => (
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth={1.8}
		strokeLinecap="round"
		strokeLinejoin="round"
		className={props.className ?? "h-5 w-5"}
		role={props.label === undefined ? undefined : "img"}
		aria-hidden={props.label === undefined}
		aria-label={props.label}
	>
		{PATHS[props.name]}
	</svg>
);
