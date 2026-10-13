import { PAYMENT_METHOD, PAYMENT_STATUS, type TPaymentMethod, type TPaymentStatus } from "@trayek/contracts";

export const CHECKOUT_MESSAGE = {
	HOLD_BANNER: "Kursi ditahan untuk Anda",
	HOLD_URGENT: "Segera selesaikan pesanan",
	HOLD_EXPIRED_TITLE: "Waktu penahanan habis",
	HOLD_EXPIRED_BODY: "Kursi sudah dilepas untuk penumpang lain. Silakan pilih kursi lagi.",
	CHOOSE_AGAIN: "Pilih kursi lagi",
	SUMMARY_TITLE: "Ringkasan pesanan",
	BOOKING_CODE: "Kode pesanan",
	CONTACT_TITLE: "Data pemesan",
	CONTACT_HINT: "E-tiket dan info perjalanan dikirim ke kontak ini.",
	NAME: "Nama lengkap",
	NAME_PLACEHOLDER: "Sesuai kartu identitas",
	PHONE: "Nomor WhatsApp",
	PHONE_PLACEHOLDER: "0812 3456 7890",
	EMAIL: "Email (opsional)",
	EMAIL_PLACEHOLDER: "nama@contoh.com",
	PASSENGERS_TITLE: "Nama penumpang",
	PASSENGER_FOR_SEAT: "Penumpang kursi",
	SAME_AS_CONTACT: "Sama dengan pemesan",
	CONTINUE_TO_PAYMENT: "Lanjut ke pembayaran",
	SAVING: "Menyimpan",
	INVALID_NAME: "Isi nama minimal 2 huruf.",
	INVALID_PHONE: "Gunakan nomor ponsel Indonesia, misalnya 0812 3456 7890.",
	INVALID_EMAIL: "Format email belum benar.",
	PAYMENT_TITLE: "Pembayaran",
	TOTAL_TO_PAY: "Total pembayaran",
	CHOOSE_METHOD: "Pilih metode pembayaran",
	PAY_BEFORE: "Bayar sebelum",
	QRIS_HINT: "Pindai kode QR ini dengan aplikasi bank atau dompet digital apa pun.",
	VA_HINT: "Transfer tepat sesuai nominal ke nomor Virtual Account berikut.",
	VA_NUMBER: "Nomor Virtual Account",
	WAITING: "Menunggu konfirmasi pembayaran",
	WAITING_HINT: "Halaman ini diperbarui otomatis begitu pembayaran diterima.",
	DEMO_TITLE: "Simulasi penyedia pembayaran",
	DEMO_BODY:
		"Mode demo: tombol ini mengirim notifikasi bertanda tangan HMAC ke webhook, sama seperti penyedia pembayaran sungguhan.",
	DEMO_PAY: "Simulasikan bayar berhasil",
	DEMO_FAIL: "Simulasikan gagal",
	PAYMENT_FAILED: "Pembayaran gagal. Kursi Anda tetap ditahan, silakan coba metode lain.",
	CHANGE_METHOD: "Ganti metode",
	REFUND_TITLE: "Pembayaran diterima, kursi sudah terjual",
	REFUND_BODY:
		"Pembayaran Anda masuk setelah waktu tahan habis dan bus sudah penuh di ruas ini. Dana akan dikembalikan oleh operator.",
} as const;

export const PAYMENT_METHOD_LABEL: Record<TPaymentMethod, string> = {
	[PAYMENT_METHOD.QRIS]: "QRIS",
	[PAYMENT_METHOD.VIRTUAL_ACCOUNT]: "Virtual Account",
};

export const PAYMENT_METHOD_HINT: Record<TPaymentMethod, string> = {
	[PAYMENT_METHOD.QRIS]: "Semua aplikasi bank dan dompet digital",
	[PAYMENT_METHOD.VIRTUAL_ACCOUNT]: "Transfer dari ATM, mobile banking atau internet banking",
};

export const PAYMENT_STATUS_LABEL: Record<TPaymentStatus, string> = {
	[PAYMENT_STATUS.PENDING]: "Menunggu pembayaran",
	[PAYMENT_STATUS.PAID]: "Lunas",
	[PAYMENT_STATUS.FAILED]: "Gagal",
	[PAYMENT_STATUS.EXPIRED]: "Kedaluwarsa",
	[PAYMENT_STATUS.REFUNDED]: "Dikembalikan",
};
