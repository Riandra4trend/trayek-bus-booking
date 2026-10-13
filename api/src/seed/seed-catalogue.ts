import { LAYOUT_CODE, type TLayoutCode, type TVehicleClass, VEHICLE_CLASS } from "@trayek/contracts";

export type TSeedCity = { code: string; name: string; province: string };
export type TSeedStop = { code: string; cityCode: string; name: string };
export type TSeedRouteStop = { stopCode: string; offsetMinutes: number; fareToNext: number | null };
export type TSeedWaitingRoom = {
	routeId: string;
	daysAhead: number;
	ratePerMinute: number;
	burst: number;
};

export const SEED_WAITING_ROOMS: readonly TSeedWaitingRoom[] = [
	{ routeId: "rte-jkt-smg", daysAhead: 3, ratePerMinute: 30, burst: 10 },
];

export type TSeedRoute = {
	id: string;
	code: string;
	name: string;
	vehicleClass: TVehicleClass;
	layoutCode: TLayoutCode;
	vehiclePrefix: string;
	departures: readonly string[];
	blockedSeats: readonly string[];
	stops: readonly TSeedRouteStop[];
};

export const SEED_CITIES: readonly TSeedCity[] = [
	{ code: "JKT", name: "Jakarta", province: "DKI Jakarta" },
	{ code: "BKS", name: "Bekasi", province: "Jawa Barat" },
	{ code: "PWK", name: "Purwakarta", province: "Jawa Barat" },
	{ code: "CKP", name: "Cikampek", province: "Jawa Barat" },
	{ code: "CRB", name: "Cirebon", province: "Jawa Barat" },
	{ code: "TGL", name: "Tegal", province: "Jawa Tengah" },
	{ code: "PKL", name: "Pekalongan", province: "Jawa Tengah" },
	{ code: "SMG", name: "Semarang", province: "Jawa Tengah" },
	{ code: "BDG", name: "Bandung", province: "Jawa Barat" },
	{ code: "GRT", name: "Garut", province: "Jawa Barat" },
	{ code: "TSM", name: "Tasikmalaya", province: "Jawa Barat" },
	{ code: "BJR", name: "Banjar", province: "Jawa Barat" },
	{ code: "PWT", name: "Purwokerto", province: "Jawa Tengah" },
	{ code: "KBM", name: "Kebumen", province: "Jawa Tengah" },
	{ code: "YOG", name: "Yogyakarta", province: "DI Yogyakarta" },
];

export const SEED_STOPS: readonly TSeedStop[] = [
	{ code: "JKT-PGB", cityCode: "JKT", name: "Terminal Pulo Gebang" },
	{ code: "JKT-KNG", cityCode: "JKT", name: "Titik Jemput Kuningan" },
	{ code: "BKS-BRT", cityCode: "BKS", name: "Titik Jemput Bekasi Barat" },
	{ code: "PWK-SDG", cityCode: "PWK", name: "Titik Jemput Sadang" },
	{ code: "CKP-CKP", cityCode: "CKP", name: "Titik Naik Cikampek" },
	{ code: "CRB-HJM", cityCode: "CRB", name: "Terminal Harjamukti" },
	{ code: "TGL-TGL", cityCode: "TGL", name: "Terminal Tegal" },
	{ code: "PKL-PKL", cityCode: "PKL", name: "Terminal Pekalongan" },
	{ code: "SMG-MKG", cityCode: "SMG", name: "Terminal Mangkang" },
	{ code: "BDG-LWP", cityCode: "BDG", name: "Terminal Leuwipanjang" },
	{ code: "BDG-PST", cityCode: "BDG", name: "Titik Jemput Pasteur" },
	{ code: "GRT-GTR", cityCode: "GRT", name: "Terminal Guntur" },
	{ code: "TSM-IND", cityCode: "TSM", name: "Terminal Indihiang" },
	{ code: "BJR-BJR", cityCode: "BJR", name: "Terminal Banjar" },
	{ code: "PWT-BLP", cityCode: "PWT", name: "Terminal Bulupitu" },
	{ code: "KBM-KBM", cityCode: "KBM", name: "Terminal Kebumen" },
	{ code: "YOG-GWN", cityCode: "YOG", name: "Terminal Giwangan" },
];

export const SEED_ROUTES: readonly TSeedRoute[] = [
	{
		id: "rte-jkt-smg",
		code: "JKT-SMG",
		name: "Jakarta - Semarang via Pantura",
		vehicleClass: VEHICLE_CLASS.EXECUTIVE,
		layoutCode: LAYOUT_CODE.EXECUTIVE_32,
		vehiclePrefix: "TRY-1",
		departures: ["07:00", "13:00", "20:30"],
		blockedSeats: ["1A"],
		stops: [
			{ stopCode: "JKT-PGB", offsetMinutes: 0, fareToNext: 45000 },
			{ stopCode: "CKP-CKP", offsetMinutes: 80, fareToNext: 85000 },
			{ stopCode: "CRB-HJM", offsetMinutes: 215, fareToNext: 45000 },
			{ stopCode: "TGL-TGL", offsetMinutes: 305, fareToNext: 35000 },
			{ stopCode: "PKL-PKL", offsetMinutes: 370, fareToNext: 60000 },
			{ stopCode: "SMG-MKG", offsetMinutes: 480, fareToNext: null },
		],
	},
	{
		id: "rte-bdg-yog",
		code: "BDG-YOG",
		name: "Bandung - Yogyakarta Lintas Selatan",
		vehicleClass: VEHICLE_CLASS.SUITE,
		layoutCode: LAYOUT_CODE.SUITE_21,
		vehiclePrefix: "TRY-2",
		departures: ["08:00", "19:00"],
		blockedSeats: ["1C"],
		stops: [
			{ stopCode: "BDG-LWP", offsetMinutes: 0, fareToNext: 40000 },
			{ stopCode: "GRT-GTR", offsetMinutes: 95, fareToNext: 40000 },
			{ stopCode: "TSM-IND", offsetMinutes: 185, fareToNext: 45000 },
			{ stopCode: "BJR-BJR", offsetMinutes: 260, fareToNext: 70000 },
			{ stopCode: "PWT-BLP", offsetMinutes: 380, fareToNext: 50000 },
			{ stopCode: "KBM-KBM", offsetMinutes: 470, fareToNext: 65000 },
			{ stopCode: "YOG-GWN", offsetMinutes: 600, fareToNext: null },
		],
	},
	{
		id: "rte-jkt-bdg",
		code: "JKT-BDG",
		name: "Shuttle Jakarta - Bandung",
		vehicleClass: VEHICLE_CLASS.SHUTTLE,
		layoutCode: LAYOUT_CODE.SHUTTLE_12,
		vehiclePrefix: "TRY-3",
		departures: ["06:00", "09:00", "12:00", "15:00", "18:00"],
		blockedSeats: [],
		stops: [
			{ stopCode: "JKT-KNG", offsetMinutes: 0, fareToNext: 35000 },
			{ stopCode: "BKS-BRT", offsetMinutes: 45, fareToNext: 45000 },
			{ stopCode: "PWK-SDG", offsetMinutes: 130, fareToNext: 70000 },
			{ stopCode: "BDG-PST", offsetMinutes: 195, fareToNext: null },
		],
	},
];
