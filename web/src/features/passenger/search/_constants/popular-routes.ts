export type TPopularRoute = {
	from: string;
	to: string;
};

export const POPULAR_ROUTES: readonly TPopularRoute[] = [
	{ from: "JKT", to: "SMG" },
	{ from: "BDG", to: "YOG" },
	{ from: "JKT", to: "BDG" },
	{ from: "CRB", to: "SMG" },
	{ from: "TSM", to: "PWT" },
];

export const DEFAULT_SEARCH = {
	FROM: "JKT",
	TO: "SMG",
	PAX: 1,
	MAX_PAX: 6,
	DATE_OPTIONS: 7,
} as const;
