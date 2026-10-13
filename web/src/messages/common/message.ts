import { BOOKING_STATUS, type TBookingStatus, type TVehicleClass, VEHICLE_CLASS } from "@trayek/contracts";

export const COMMON_MESSAGE = {
	BRAND: "Trayek",
	BRAND_TAGLINE: "Bus & travel antarkota",
	OPERATOR_CONSOLE: "Konsol operator",
	PASSENGER_APP: "Aplikasi penumpang",
	BACK: "Kembali",
	RETRY: "Coba lagi",
	LOADING: "Memuat data",
	VERSION_PREFIX: "Versi",
	SYNTHETIC_DATA: "Data sintetis untuk demo",
	PER_PERSON: "/orang",
	SEAT: "Kursi",
	SEATS_UNIT: "kursi",
	WIB: "WIB",
	ARROW: "→",
	SEPARATOR: "·",
	LIST_SEPARATOR: ", ",
	DEMO_BADGE: "Demo",
	FOOTER_NOTE: "Prototipe Trayek. Semua nama, nomor dan transaksi adalah data sintetis.",
	NOT_FOUND_TITLE: "Halaman tidak ditemukan",
	NOT_FOUND_BODY: "Alamat yang Anda buka tidak ada. Kembali ke beranda untuk mencari perjalanan.",
	HOME: "Ke beranda",
	COPY: "Salin",
	COPIED: "Tersalin",
} as const;

export const VEHICLE_CLASS_LABEL: Record<TVehicleClass, string> = {
	[VEHICLE_CLASS.EXECUTIVE]: "Eksekutif 2-2",
	[VEHICLE_CLASS.SUITE]: "Suite 2-1",
	[VEHICLE_CLASS.SHUTTLE]: "Shuttle 1-2",
};

export const BOOKING_STATUS_LABEL: Record<TBookingStatus, string> = {
	[BOOKING_STATUS.HELD]: "Kursi ditahan",
	[BOOKING_STATUS.PENDING_PAYMENT]: "Menunggu pembayaran",
	[BOOKING_STATUS.CONFIRMED]: "Terkonfirmasi",
	[BOOKING_STATUS.EXPIRED]: "Kedaluwarsa",
	[BOOKING_STATUS.CANCELLED]: "Dibatalkan",
	[BOOKING_STATUS.REFUND_REQUIRED]: "Perlu pengembalian dana",
};
