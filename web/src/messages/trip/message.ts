import { SEAT_STATE, type TSeatState } from "@trayek/contracts";

export const TRIP_MESSAGE = {
	TITLE: "Pilih kursi",
	YOUR_SEGMENT: "Ruas Anda",
	LEGS_OF: "dari",
	LEGS_UNIT: "ruas",
	SEGMENT_HINT: "Ketersediaan kursi dihitung hanya untuk ruas ini.",
	FRONT: "Depan",
	DRIVER: "Sopir",
	DOOR: "Pintu",
	LEGEND_TITLE: "Keterangan kursi",
	SELECTED: "Kursi dipilih",
	NONE_SELECTED: "Belum ada kursi dipilih",
	SELECT_UP_TO: "Pilih hingga",
	TOTAL: "Total",
	HOLD: "Tahan kursi",
	HOLD_NOTE: "Kursi ditahan 10 menit untuk Anda",
	HOLDING: "Menahan kursi",
	SEAT_MAP_LABEL: "Denah kursi",
	FARE_FOR_SEGMENT: "Tarif ruas ini",
	REFRESHED: "Denah diperbarui otomatis",
	SEAT_ARIA: "Kursi",
	FOR_SEGMENT: "untuk",
} as const;

export const SEAT_STATE_LABEL: Record<TSeatState, string> = {
	[SEAT_STATE.AVAILABLE]: "Tersedia",
	[SEAT_STATE.YOURS]: "Pilihan Anda",
	[SEAT_STATE.HELD]: "Ditahan penumpang lain",
	[SEAT_STATE.SOLD]: "Terjual",
	[SEAT_STATE.BLOCKED]: "Tidak dijual",
};

export const SEAT_STATE_SHORT: Record<TSeatState, string> = {
	[SEAT_STATE.AVAILABLE]: "",
	[SEAT_STATE.YOURS]: "✓",
	[SEAT_STATE.HELD]: "…",
	[SEAT_STATE.SOLD]: "×",
	[SEAT_STATE.BLOCKED]: "#",
};
