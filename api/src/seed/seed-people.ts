import type { TRandom } from "./prng";

export const SYNTHETIC_FIRST_NAMES: readonly string[] = [
	"Ayu",
	"Bagas",
	"Citra",
	"Dimas",
	"Eka",
	"Fajar",
	"Gita",
	"Hendra",
	"Intan",
	"Kurnia",
	"Laras",
	"Maya",
	"Nanda",
	"Oki",
	"Putri",
	"Rangga",
	"Sekar",
	"Tegar",
	"Umi",
	"Vina",
	"Wahyu",
	"Yogi",
	"Zahra",
	"Rizky",
	"Annisa",
	"Bayu",
	"Dinda",
	"Galih",
	"Nurul",
	"Rina",
	"Teguh",
	"Wulan",
	"Yusuf",
	"Fikri",
	"Salsa",
	"Arif",
	"Dewanti",
	"Ilham",
	"Ratna",
	"Satria",
];

export const SYNTHETIC_LAST_NAMES: readonly string[] = [
	"Pratama",
	"Saputra",
	"Hidayat",
	"Nugroho",
	"Kusuma",
	"Setiawan",
	"Permana",
	"Ramadhan",
	"Wibowo",
	"Hakim",
	"Lubis",
	"Siregar",
	"Harahap",
	"Sinaga",
	"Tanjung",
	"Syahputra",
	"Firmansyah",
	"Maharani",
	"Anggraini",
	"Puspita",
	"Rahayu",
	"Utami",
	"Wulandari",
	"Kurniawan",
	"Gunawan",
	"Prasetyo",
	"Handayani",
	"Rosadi",
	"Fauzi",
	"Hasibuan",
];

const PHONE_PREFIX = "+628120000";
const PHONE_SUFFIX_DIGITS = 4;
const EMAIL_DOMAIN = "example.com";

export type TSyntheticPerson = {
	name: string;
	phone: string;
	email: string;
};

export const syntheticPerson = (random: TRandom): TSyntheticPerson => {
	const first = random.pick(SYNTHETIC_FIRST_NAMES);
	const last = random.pick(SYNTHETIC_LAST_NAMES);
	const suffix = String(random.int(0, 9999)).padStart(PHONE_SUFFIX_DIGITS, "0");
	return {
		name: `${first} ${last}`,
		phone: `${PHONE_PREFIX}${suffix}`,
		email: `${first}.${last}.${suffix}@${EMAIL_DOMAIN}`.toLowerCase(),
	};
};
