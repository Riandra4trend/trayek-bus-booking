import { ERROR_CODE } from "@trayek/contracts";
import { CLIENT_ERROR_CODE, type TClientErrorCode } from "../../lib/api-error";

export const ERROR_COPY: Record<TClientErrorCode, string> = {
	[ERROR_CODE.VALIDATION_ERROR]: "Periksa kembali isian Anda.",
	[ERROR_CODE.NOT_FOUND]: "Data yang Anda cari tidak ditemukan.",
	[ERROR_CODE.TRIP_NOT_FOUND]: "Perjalanan ini tidak ditemukan.",
	[ERROR_CODE.TRIP_CLOSED]: "Penjualan untuk ruas ini sudah ditutup.",
	[ERROR_CODE.BOOKING_NOT_FOUND]: "Pesanan tidak ditemukan.",
	[ERROR_CODE.BOOKING_FORBIDDEN]: "Pesanan ini tidak dapat dibuka dari perangkat ini.",
	[ERROR_CODE.INVALID_SEGMENT]: "Pilih titik naik sebelum titik turun.",
	[ERROR_CODE.UNKNOWN_SEAT]: "Kursi tersebut tidak ada di armada ini.",
	[ERROR_CODE.SEAT_UNAVAILABLE]:
		"Kursi yang Anda pilih baru saja diambil penumpang lain. Silakan pilih kursi lain.",
	[ERROR_CODE.SEAT_OCCUPIED]: "Kursi ini sudah dipesan atau sedang ditahan, jadi tidak bisa diblokir.",
	[ERROR_CODE.ROUTE_NOT_FOUND]: "Rute ini tidak ditemukan.",
	[ERROR_CODE.ADMISSION_REQUIRED]:
		"Perjalanan ini sedang ramai. Anda perlu masuk antrean ruang tunggu sebelum menahan kursi.",
	[ERROR_CODE.ADMISSION_TICKET_NOT_FOUND]: "Nomor antrean Anda tidak ditemukan. Silakan antre kembali.",
	[ERROR_CODE.WAITING_ROOM_DISABLED]: "Aktifkan ruang tunggu terlebih dahulu sebelum simulasi lonjakan.",
	[ERROR_CODE.HOLD_EXPIRED]: "Waktu penahanan kursi sudah habis. Silakan pilih kursi lagi.",
	[ERROR_CODE.BOOKING_NOT_EDITABLE]: "Pesanan ini sudah tidak dapat diubah.",
	[ERROR_CODE.BOOKING_NOT_PAYABLE]: "Lengkapi data penumpang sebelum membayar.",
	[ERROR_CODE.PASSENGERS_MISMATCH]: "Isi satu nama penumpang untuk setiap kursi.",
	[ERROR_CODE.PAYMENT_NOT_FOUND]: "Pembayaran tidak ditemukan.",
	[ERROR_CODE.WEBHOOK_SIGNATURE_INVALID]: "Tanda tangan notifikasi pembayaran tidak valid.",
	[ERROR_CODE.WEBHOOK_TIMESTAMP_STALE]: "Notifikasi pembayaran sudah kedaluwarsa.",
	[ERROR_CODE.TICKETS_NOT_ISSUED]: "E-tiket terbit setelah pembayaran diterima.",
	[ERROR_CODE.TICKET_INVALID]: "Kode tiket tidak valid atau sudah diubah.",
	[ERROR_CODE.TICKET_EXPIRED]: "Tiket ini sudah kedaluwarsa.",
	[ERROR_CODE.TICKET_WRONG_TRIP]: "Tiket ini untuk perjalanan lain.",
	[ERROR_CODE.TICKET_WRONG_STOP]: "Penumpang ini naik di pemberhentian lain.",
	[ERROR_CODE.TICKET_NOT_ACTIVE]: "Tiket ini sudah tidak aktif.",
	[ERROR_CODE.DEMO_DISABLED]: "Fitur demo tidak aktif di lingkungan ini.",
	[ERROR_CODE.SERVICE_MISCONFIGURED]: "Layanan sedang tidak dapat digunakan. Hubungi admin.",
	[ERROR_CODE.INTERNAL_ERROR]: "Terjadi kesalahan di server kami.",
	[CLIENT_ERROR_CODE.NETWORK]: "Tidak ada koneksi internet. Periksa jaringan Anda lalu coba lagi.",
	[CLIENT_ERROR_CODE.SERVER_UNREACHABLE]: "Server tidak dapat dihubungi. Coba beberapa saat lagi.",
};

export const ERROR_UI = {
	TITLE: "Ada kendala",
	REFERENCE: "Kode referensi",
	UNKNOWN: "Terjadi kesalahan yang tidak terduga.",
} as const;
