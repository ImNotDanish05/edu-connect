import type { EducationLevel } from "@open-lms/types";

/**
 * Katalog akademik demo EduConnect (Khusus SD, SMP, dan SMA / SMK — Kurikulum Merdeka):
 * 5 kategori sekolah, 3 pengajar utama fiktif, dan 12 modul pembelajaran
 * (video, artikel, PDF, kuis, tugas proyek). 4 modul diset FREE dan setiap modul berbayar
 * menyediakan minimal 1 video preview gratis. Seluruh nama & institusi bersifat fiktif.
 */

export interface DemoQuestion {
  kind: "SINGLE" | "MULTI" | "TRUE_FALSE" | "SHORT_TEXT";
  prompt: string;
  explanation: string;
  options?: [string, boolean][];
  accepted?: string[];
}

export type DemoItem =
  | { kind: "VIDEO"; title: string; minutes: number; preview?: boolean; notes?: string }
  | { kind: "ARTICLE"; title: string; minutes: number; body: string; preview?: boolean }
  | { kind: "PDF"; title: string; minutes: number; heading: string; points: string[] }
  | { kind: "QUIZ"; title: string; pass: number; minutes: number; questions: DemoQuestion[]; attempts?: number; timed?: number }
  | { kind: "ASSIGNMENT"; title: string; minutes: number; instructions: string; rubric: [string, string, number][]; dueDays?: number };

export interface DemoCourse {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";
  educationLevels: EducationLevel[];
  access: "FREE" | "PAID" | "SUBSCRIPTION_ONLY";
  usd?: number;
  inr?: number;
  idr?: number;
  compareUsd?: number;
  compareIdr?: number;
  featured?: boolean;
  inPlan?: boolean;
  instructors: number[];
  description: string;
  outcomes: string[];
  prerequisites: string[];
  sections: { title: string; items: DemoItem[] }[];
}

export const CATEGORIES = [
  { slug: "sd-dasar-dan-ipas", name: "SD: Matematika, Literasi & IPAS", description: "Fondasi berhitung, membaca nyaring, Bahasa Inggris dasar, dan IPAS Kurikulum Merdeka untuk siswa SD." },
  { slug: "smp-sains-dan-ips", name: "SMP: Matematika, IPA & IPS Terpadu", description: "Aljabar, geometri, Fisika-Biologi terpadu, dan wawasan geografi-sejarah-ekonomi siswa SMP." },
  { slug: "sma-saintek-dan-soshum", name: "SMA: Pendalaman Saintek & Soshum", description: "Konsep inti Fisika, Kimia, Biologi, Ekonomi, Geografi, dan Sosiologi SMA Kurikulum Merdeka." },
  { slug: "persiapan-snbt-dan-olimpiade", name: "SMA/SMK: UTBK-SNBT & Olimpiade", description: "Penalaran matematika, literasi bahasa, dan pembinaan Olimpiade Sains Nasional (OSN) pelajar." },
  { slug: "kejuruan-smk-dan-keterampilan", name: "SMK & Keterampilan Pelajar", description: "Komunikasi profesional, presentasi karya, dan kesiapan praktik kerja lapangan untuk siswa SMK & SMA." },
] as const;

export const INSTRUCTORS = [
  {
    name: "Rizky Pratama",
    headline: "Mentor FEB UNDIP · Ekonomi SMA, Penalaran Kuantitatif & Persiapan SNBT",
    bio: "Rizky membimbing siswa SD, SMP, hingga SMA/SMK dalam memahami konsep matematika, ekonomi, dan strategi pengerjaan soal UTBK-SNBT secara runtut.",
  },
  {
    name: "Alya Maharani",
    headline: "Tutor Sains & Matematika · Pembina Olimpiade IPA, Fisika & Kimia Pelajar",
    bio: "Alya berfokus pada pengajaran IPAS SD, IPA Terpadu SMP, serta Fisika dan Kimia kontekstual SMA tanpa bergantung pada hafalan rumus.",
  },
  {
    name: "Bagas Wicaksono",
    headline: "Pembimbing Literasi, Public Speaking & Kesiapan Kerja Siswa SMA/SMK",
    bio: "Bagas mendampingi pelajar SD–SMA/SMK dalam literasi Bahasa Indonesia & Inggris, penulisan esai lomba pelajar, serta keterampilan komunikasi presentasi SMK.",
  },
] as const;

export const LEARNERS = [
  "Juniper Vale", "Theo Marsh", "Amara Lindqvist", "Kenji Watanabe", "Sofia Delgado", "Noah Brennan", "Leila Haddad", "Oscar Nyberg", "Ava Castellanos",
  "Rohan Mehta", "Isla Fitzgerald", "Mateo Ruiz", "Hana Kobayashi", "Elias Moreau", "Zara Ahmed", "Lucas Ferreira", "Mira Petrova", "Samuel Osei",
  "Clara Jensen", "Arjun Nair", "Nina Kowalski", "Felix Hartmann", "Yara Saleh", "Ethan Park", "Lina Bauer", "Omar Farouk", "Grace Liu",
  "Tomás Silva", "Ingrid Solberg", "Kofi Mensah", "Anika Sharma", "Leo Rossi", "Chloe Martin", "Dev Patel", "Esme Walsh", "Hugo Lambert",
] as const;

const vid = (title: string, minutes: number, preview = false, notes?: string): DemoItem => ({ kind: "VIDEO", title, minutes, preview, notes });
const art = (title: string, minutes: number, body: string, preview = false): DemoItem => ({ kind: "ARTICLE", title, minutes, body, preview });

const SD_MATH_QUIZ: DemoQuestion[] = [
  { kind: "SINGLE", prompt: "Berapakah hasil dari 3/4 + 1/2?", explanation: "Samakan penyebut menjadi 4: 3/4 + 2/4 = 5/4 atau 1 1/4.", options: [["5/4 (1 1/4)", true], ["4/6", false], ["1/2", false]] },
  { kind: "TRUE_FALSE", prompt: "Keliling persegi dengan panjang sisi 8 cm adalah 32 cm.", explanation: "Keliling persegi = 4 × sisi = 4 × 8 cm = 32 cm.", options: [["Benar", true], ["Salah", false]] },
  { kind: "SHORT_TEXT", prompt: "Jika Ibu membeli 3 kotak pensil berisi masing-masing 12 pensil, berapa jumlah seluruh pensil?", explanation: "3 × 12 = 36 pensil.", accepted: ["36"] },
];

const IPAS_QUIZ: DemoQuestion[] = [
  { kind: "SINGLE", prompt: "Perubahan wujud air dari cair menjadi uap air karena pemanasan disebut...", explanation: "Penguapan (evaporasi) terjadi saat benda cair menyerap panas dan berubah menjadi gas.", options: [["Menguap", true], ["Membeku", false], ["Mengembun", false]] },
  { kind: "MULTI", prompt: "Manakah yang termasuk sumber energi terbarukan di sekitar kita?", explanation: "Cahaya matahari, angin, dan air mengalir dapat diperbarui secara alami.", options: [["Cahaya matahari", true], ["Angin", true], ["Air terjun", true], ["Batu bara", false]] },
  { kind: "TRUE_FALSE", prompt: "Peta konvensional dan peta digital sama-sama membantu mengenali letak geografis suatu daerah.", explanation: "Keduanya berfungsi menampilkan informasi keruangan permukaan bumi.", options: [["Benar", true], ["Salah", false]] },
];

const SMP_MATH_QUIZ: DemoQuestion[] = [
  { kind: "SINGLE", prompt: "Jika 3x - 5 = 16, berapakah nilai x?", explanation: "3x = 21, sehingga x = 7.", options: [["7", true], ["5", false], ["11", false]] },
  { kind: "SINGLE", prompt: "Pada segitiga siku-siku dengan sisi siku 6 cm dan 8 cm, panjang sisi miringnya adalah...", explanation: "Teorema Pythagoras: √(6² + 8²) = √100 = 10 cm.", options: [["10 cm", true], ["12 cm", false], ["14 cm", false]] },
  { kind: "SHORT_TEXT", prompt: "Gradien garis lurus dengan persamaan y = 4x - 7 adalah...", explanation: "Pada bentuk y = mx + c, koefisien x adalah gradien m = 4.", accepted: ["4"] },
];

const SNBT_QUIZ: DemoQuestion[] = [
  { kind: "SINGLE", prompt: "Jika rasio siswa kelas A dan B adalah 3 : 5 dan selisihnya 12 orang, berapa jumlah siswa kelas A?", explanation: "Selisih 2 bagian = 12 (1 bagian = 6). Kelas A = 3 × 6 = 18 orang.", options: [["18 orang", true], ["24 orang", false], ["30 orang", false]] },
  { kind: "MULTI", prompt: "Manakah pernyataan benar untuk barisan aritmetika dengan suku pertama a dan beda b?", explanation: "Suku ke-n adalah a + (n - 1)b dan selisih antar suku tetap sebesar b.", options: [["Un = a + (n - 1)b", true], ["Selisih dua suku berurutan konstan", true], ["Rasio antar suku selalu sama", false]] },
  { kind: "SHORT_TEXT", prompt: "Jika f(x) = 2x + 3, berapakah nilai f(4)?", explanation: "f(4) = 2(4) + 3 = 11.", accepted: ["11"] },
];

const EKONOMI_QUIZ: DemoQuestion[] = [
  { kind: "SINGLE", prompt: "Ketika harga suatu barang naik (ceteris paribus), maka menurut hukum permintaan...", explanation: "Harga dan jumlah barang yang diminta berbanding terbalik.", options: [["Jumlah barang yang diminta berkurang", true], ["Jumlah barang yang diminta bertambah", false], ["Kurva bergeser ke kanan", false]] },
  { kind: "TRUE_FALSE", prompt: "Inflasi yang tinggi menurunkan daya beli masyarakat apabila pendapatan tetap.", explanation: "Kenaikan harga umum membuat jumlah barang yang dapat dibeli berkurang.", options: [["Benar", true], ["Salah", false]] },
];

export const COURSES: DemoCourse[] = [
  // ── 3 Modul SD ──
  {
    slug: "fondasi-berhitung-dan-penalaran-matematika-sd",
    title: "Fondasi Berhitung & Penalaran Matematika SD",
    subtitle: "Operasi bilangan, pecahan, bangun datar, dan soal cerita kontekstual SD",
    category: "sd-dasar-dan-ipas",
    level: "BEGINNER",
    educationLevels: ["SD"],
    access: "PAID",
    idr: 39000,
    compareIdr: 59000,
    usd: 500,
    inr: 39900,
    featured: true,
    instructors: [0, 1],
    description: "Membantu siswa SD kelas 4–6 membangun pemahaman berhitung tanpa menghafal: mulai dari operasi campuran, pecahan senilai, persentase, hingga keliling dan luas bangun datar melalui soal cerita sehari-hari.",
    outcomes: ["Menguasai pecahan, desimal, dan perbandingan sederhana", "Menghitung luas & keliling bangun datar dengan benar", "Menyelesaikan soal cerita logika matematika SD"],
    prerequisites: ["Operasi penjumlahan dan perkalian dasar"],
    sections: [
      { title: "Bilangan & Pecahan", items: [vid("Konsep pecahan senilai dengan ilustrasi sehari-hari", 9, true), vid("Mengubah pecahan ke desimal dan persen", 11), { kind: "QUIZ", title: "Kuis: operasi pecahan & soal cerita SD", pass: 70, minutes: 5, questions: SD_MATH_QUIZ, attempts: 3 }] },
      { title: "Bangun Datar & Pengukuran", items: [vid("Keliling dan luas persegi, persegi panjang, dan segitiga", 10), { kind: "PDF", title: "Lembar Latihan Soal Cerita Matematika SD", minutes: 10, heading: "Ringkasan Rumus & Soal Latihan SD", points: ["Pecahan senilai & penyederhanaan", "Keliling & luas bangun datar", "Strategi membaca kata kunci soal cerita"] }] },
    ],
  },
  {
    slug: "eksplorasi-ipas-sd-kurikulum-merdeka",
    title: "Eksplorasi IPAS (Alam & Sosial) Kurikulum Merdeka SD",
    subtitle: "Materi terpadu IPA dan IPS untuk siswa SD kelas 3–6 (Akses Gratis)",
    category: "sd-dasar-dan-ipas",
    level: "BEGINNER",
    educationLevels: ["SD"],
    access: "FREE",
    featured: true,
    instructors: [1, 2],
    description: "Modul IPAS Kurikulum Merdeka gratis yang menggabungkan pengamatan fenomena alam (wujud zat, energi, ekosistem) dengan wawasan sosial dan keragaman daerah di Indonesia.",
    outcomes: ["Memahami perubahan wujud zat dan siklus air", "Mengenal sumber energi terbarukan di lingkungan sekitar", "Membaca peta sederhana dan keragaman budaya Nusantara"],
    prerequisites: ["Tidak ada prasyarat khusus"],
    sections: [
      { title: "Benda, Energi & Ekosistem", items: [vid("Mengenal wujud zat dan perubahannya di rumah", 8, true), vid("Energi matahari, angin, dan rantai makanan", 10), { kind: "QUIZ", title: "Kuis IPAS: energi & perubahan wujud zat", pass: 70, minutes: 5, questions: IPAS_QUIZ, attempts: 3 }] },
      { title: "Wawasan Sosial & Daerahku", items: [art("Mengenal peta Indonesia dan kegiatan ekonomi daerah", 7, "## Mengenal Daerahku\n\nSetiap wilayah di Indonesia memiliki bentang alam dan kegiatan ekonomi yang saling melengkapi—mulai dari pertanian di dataran tinggi hingga perikanan di pesisir.")] },
    ],
  },
  {
    slug: "literasi-bahasa-inggris-dan-membaca-sd",
    title: "Membaca Nyaring & Bahasa Inggris Dasar SD",
    subtitle: "Kosakata sehari-hari, kalimat sederhana, dan kepercayaan diri membaca",
    category: "sd-dasar-dan-ipas",
    level: "BEGINNER",
    educationLevels: ["SD"],
    access: "PAID",
    idr: 39000,
    usd: 500,
    inr: 39900,
    instructors: [2],
    description: "Memperkuat kemampuan membaca pemahaman teks cerita anak serta pengenalan kosakata dan percakapan Bahasa Inggris dasar yang menyenangkan untuk siswa SD.",
    outcomes: ["Memahami ide pokok paragraf pendek", "Menguasai 150+ kosakata Bahasa Inggris dasar", "Menyusun kalimat perkenalan dan aktivitas harian"],
    prerequisites: ["Mampu membaca kalimat bahasa Indonesia sederhana"],
    sections: [
      { title: "Literasi & Pemahaman Bacaan", items: [vid("Menemukan tokoh, latar, dan pesan cerita", 8, true), vid("Latihan menceritakan kembali isi bacaan", 9)] },
      { title: "English for Young Learners", items: [vid("Greetings, family, and daily routines", 11)] },
    ],
  },

  // ── 3 Modul SMP ──
  {
    slug: "aljabar-geometri-dan-bedah-soal-matematika-smp",
    title: "Aljabar, Geometri & Bedah Soal Matematika SMP",
    subtitle: "Persamaan linear, fungsi garis, teorema Pythagoras, dan persiapan ujian SMP",
    category: "smp-sains-dan-ips",
    level: "INTERMEDIATE",
    educationLevels: ["SMP"],
    access: "PAID",
    idr: 49000,
    compareIdr: 69000,
    usd: 700,
    inr: 49900,
    featured: true,
    instructors: [0, 1],
    description: "Pendalaman aljabar, sistem persamaan linear, gradien garis lurus, dan teorema Pythagoras untuk siswa SMP kelas 7–9 dengan latihan soal berjenjang.",
    outcomes: ["Menyelesaikan persamaan dan pertidaksamaan linear satu/dua variabel", "Menganalisis gradien dan grafik garis lurus", "Menerapkan teorema Pythagoras pada soal geometri SMP"],
    prerequisites: ["Operasi bilangan bulat dan pecahan"],
    sections: [
      { title: "Aljabar & Persamaan Garis", items: [vid("Menyederhanakan bentuk aljabar dan PLSV", 12, true), vid("Gradien dan persamaan garis lurus", 14), { kind: "QUIZ", title: "Kuis: aljabar, gradien & Pythagoras SMP", pass: 75, minutes: 6, questions: SMP_MATH_QUIZ, attempts: 3 }] },
      { title: "Geometri & Bangun Ruang", items: [vid("Aplikasi teorema Pythagoras dan lingkaran", 13)] },
    ],
  },
  {
    slug: "konsep-inti-ipa-terpadu-fisika-biologi-smp",
    title: "Konsep Inti IPA Terpadu: Fisika & Biologi SMP",
    subtitle: "Gerak, gaya, sistem organ, dan pewarisan sifat untuk siswa SMP (Akses Gratis)",
    category: "smp-sains-dan-ips",
    level: "BEGINNER",
    educationLevels: ["SMP"],
    access: "FREE",
    featured: true,
    instructors: [1],
    description: "Modul IPA Terpadu gratis yang membedah konsep gaya dan hukum Newton, usaha-energi, serta struktur sel, pencernaan, dan pewarisan sifat untuk siswa SMP.",
    outcomes: ["Menjelaskan hukum Newton dan penerapannya", "Memahami sistem organ manusia dan fotosintesis", "Menghitung besaran gerak lurus dan energi mekanik"],
    prerequisites: ["Pengetahuan IPAS tingkat SD"],
    sections: [
      { title: "Fisika Terpadu SMP", items: [vid("Pengukuran, gerak lurus, dan hukum Newton", 12, true), vid("Usaha, energi potensial, dan energi kinetik", 11)] },
      { title: "Biologi Terpadu SMP", items: [vid("Sel, jaringan, dan sistem pencernaan manusia", 10), { kind: "QUIZ", title: "Kuis konsep IPA terpadu SMP", pass: 70, minutes: 5, questions: IPAS_QUIZ, attempts: 3 }] },
    ],
  },
  {
    slug: "wawasan-ips-terpadu-geografi-sejarah-ekonomi-smp",
    title: "Wawasan IPS Terpadu: Geografi, Sejarah & Ekonomi SMP",
    subtitle: "Interaksi ruang, dinamika penduduk, dan kegiatan ekonomi dasar SMP",
    category: "smp-sains-dan-ips",
    level: "INTERMEDIATE",
    educationLevels: ["SMP"],
    access: "PAID",
    idr: 45000,
    usd: 600,
    inr: 44900,
    instructors: [0, 2],
    description: "Membantu siswa SMP memahami keterkaitan antara kondisi geografis Indonesia, interaksi sosial, sejarah pergerakan nasional, serta konsep dasar kebutuhan, pasar, dan uang.",
    outcomes: ["Menganalisis kondisi geografis ASEAN dan Indonesia", "Memahami konsep permintaan, penawaran, dan pelaku ekonomi", "Merangkum lini masa sejarah kemerdekaan Indonesia"],
    prerequisites: ["Tidak ada prasyarat khusus"],
    sections: [
      { title: "Geografi & Interaksi Sosial", items: [vid("Letak astronomis-geografis Indonesia dan ASEAN", 10, true), vid("Lembaga sosial dan dinamika kependudukan", 9)] },
      { title: "Ekonomi Dasar & Sejarah SMP", items: [vid("Kelangkaan, kebutuhan, dan kegiatan ekonomi", 11), { kind: "QUIZ", title: "Kuis pengantar ekonomi & IPS SMP", pass: 70, minutes: 5, questions: EKONOMI_QUIZ, attempts: 3 }] },
    ],
  },

  // ── 6 Modul SMA / SMK ──
  {
    slug: "penalaran-matematika-dan-kuantitatif-snbt",
    title: "Penalaran Matematika & Kuantitatif UTBK-SNBT",
    subtitle: "Strategi bedah soal logika numerik, aljabar, peluang, dan data SNBT (Akses Gratis)",
    category: "persiapan-snbt-dan-olimpiade",
    level: "INTERMEDIATE",
    educationLevels: ["SMA"],
    access: "FREE",
    featured: true,
    instructors: [0, 1],
    description: "Modul persiapan SNBT gratis untuk siswa SMA/SMK: melatih pemahaman pola bilangan, rasio, statistika deskriptif, peluang, serta kecukupan data agar siap menghadapi tes penalaran kuantitatif.",
    outcomes: ["Menguasai strategi soal kecukupan data (P vs Q)", "Menyelesaikan soal rasio, aritmetika, dan peluang dengan cepat", "Mengenali jebakan umum pada grafik dan tabel SNBT"],
    prerequisites: ["Matematika SMP dan dasar aljabar SMA"],
    sections: [
      { title: "Aritmetika, Aljabar & Rasio SNBT", items: [vid("Strategi membaca soal cerita dan perbandingan", 11, true), vid("Barisan, deret, dan fungsi kuadrat pada SNBT", 13), { kind: "QUIZ", title: "Latihan soal Penalaran Kuantitatif SNBT", pass: 75, minutes: 8, questions: SNBT_QUIZ, attempts: 3 }] },
      { title: "Statistika & Peluang", items: [vid("Kaidah pencacahan, kombinasi, dan peluang kejadian", 14)] },
    ],
  },
  {
    slug: "literasi-bahasa-indonesia-dan-inggris-snbt",
    title: "Literasi Bahasa Indonesia & Bahasa Inggris SNBT",
    subtitle: "Membedah wacana panjang, inferensi penulis, dan tata bahasa kontekstual",
    category: "persiapan-snbt-dan-olimpiade",
    level: "INTERMEDIATE",
    educationLevels: ["SMA"],
    access: "PAID",
    idr: 59000,
    compareIdr: 89000,
    usd: 800,
    inr: 59900,
    instructors: [2],
    description: "Melatih siswa SMA/SMK membaca cepat dan akurat untuk subtes Literasi Bahasa Indonesia, Pengetahuan & Pemahaman Umum (PPU), serta Literasi Bahasa Inggris SNBT.",
    outcomes: ["Menemukan gagasan utama dan sikap penulis dalam teks panjang", "Mengidentifikasi kalimat efektif dan EYD V", "Menjawab soal inference dan author's tone Bahasa Inggris"],
    prerequisites: ["Kemampuan membaca teks Bahasa Indonesia dan Inggris dasar"],
    sections: [
      { title: "Literasi Bahasa Indonesia & PPU", items: [vid("Teknik skimming & scanning teks argumen panjang", 10, true), vid("Kalimat efektif, kohesi, dan makna implisit", 12)] },
      { title: "Reading Comprehension SNBT", items: [vid("Main idea, inference, and author's purpose", 13), { kind: "PDF", title: "Paket Latihan Teks Literasi SNBT", minutes: 15, heading: "Kumpulan Bacaan & Pembahasan", points: ["5 bacaan tipe UTBK Bahasa Indonesia", "5 bacaan tipe UTBK Bahasa Inggris", "Kunci analisis jawaban salah"] }] },
    ],
  },
  {
    slug: "fisika-dan-kimia-kontekstual-sma",
    title: "Fisika & Kimia Kontekstual SMA (Kurikulum Merdeka)",
    subtitle: "Dinamika, listrik-magnet, stoikiometri, dan kesetimbangan kimia SMA",
    category: "sma-saintek-dan-soshum",
    level: "INTERMEDIATE",
    educationLevels: ["SMA"],
    access: "PAID",
    idr: 69000,
    usd: 900,
    inr: 64900,
    instructors: [1],
    description: "Pendalaman konsep Saintek SMA kelas 10–12 yang mengaitkan hukum fisika dan reaksi kimia dengan eksperimen nyata serta soal ujian sekolah dan seleksi PTN.",
    outcomes: ["Menganalisis dinamika gerak, usaha-energi, dan rangkaian listrik", "Menghitung stoikiometri reaksi dan pH larutan", "Memahami laju reaksi dan kesetimbangan kimia"],
    prerequisites: ["IPA Terpadu SMP"],
    sections: [
      { title: "Fisika SMA: Mekanika & Listrik", items: [vid("Vektor, kinematika, dan dinamika gerak", 13, true), vid("Hukum Ohm, rangkaian seri-paralel, dan daya listrik", 14)] },
      { title: "Kimia SMA: Stoikiometri & Larutan", items: [vid("Konsep mol, pereaksi pembatas, dan kadar zat", 12), vid("Asam-basa, pH, dan larutan penyangga", 14)] },
    ],
  },
  {
    slug: "ekonomi-geografi-dan-sosiologi-soshum-sma",
    title: "Ekonomi, Geografi & Sosiologi Soshum SMA",
    subtitle: "Mekanisme pasar, kebijakan moneter-fiskal, SIG, dan struktur sosial SMA",
    category: "sma-saintek-dan-soshum",
    level: "INTERMEDIATE",
    educationLevels: ["SMA"],
    access: "PAID",
    idr: 59000,
    usd: 800,
    inr: 54900,
    instructors: [0, 2],
    description: "Membahas tuntas topik inti rumpun IPS/Soshum SMA: permintaan-penawaran, pendapatan nasional, kebijakan ekonomi, geografi kebencanaan & SIG, serta dinamika sosial masyarakat.",
    outcomes: ["Menganalisis keseimbangan pasar, elastisitas, dan inflasi", "Memahami peran bank sentral dan kebijakan fiskal", "Menghubungkan konsep geografi dan sosiologi dengan isu Indonesia"],
    prerequisites: ["IPS Terpadu SMP"],
    sections: [
      { title: "Ekonomi Mikro & Makro SMA", items: [vid("Permintaan, penawaran, dan keseimbangan pasar", 11, true), vid("Pendapatan nasional, inflasi, dan APBN", 13), { kind: "QUIZ", title: "Kuis ekonomi mikro & makro SMA", pass: 75, minutes: 6, questions: EKONOMI_QUIZ, attempts: 3 }] },
      { title: "Geografi & Sosiologi Kontekstual", items: [vid("Penginderaan jauh, SIG, dan mitigasi bencana", 12), vid("Stratifikasi, mobilitas, dan perubahan sosial", 11)] },
    ],
  },
  {
    slug: "pembinaan-olimpiade-sains-nasional-osn-sma",
    title: "Pembinaan Olimpiade Sains Nasional (OSN) SMA",
    subtitle: "Teori bilangan, kombinatorika, dan penalaran analitis tingkat kompetisi",
    category: "persiapan-snbt-dan-olimpiade",
    level: "ADVANCED",
    educationLevels: ["SMA"],
    access: "SUBSCRIPTION_ONLY",
    instructors: [0, 1],
    description: "Program intensif khusus pelanggan paket belajar untuk siswa SMA/SMK yang mempersiapkan OSN-K dan OSN-P: pembuktian matematis, teori bilangan, kombinatorika, dan studi kasus sains analitis.",
    outcomes: ["Menguasai prinsip induksi, modulo, dan keterbagian", "Menerapkan Prinsip Sarang Merpati dan kombinatorika", "Menyusun argumen pembuktian tertulis yang rapi untuk soal uraian OSN"],
    prerequisites: ["Aljabar dan fungsi SMA"],
    sections: [
      { title: "Teori Bilangan & Pembuktian", items: [vid("Keterbagian, FPB, dan aritmetika modulo", 14, true), vid("Strategi pembuktian induksi matematika", 13)] },
      { title: "Kombinatorika & Soal HOTS OSN", items: [vid("Prinsip sarang merpati dan permutasi-kombinasi lanjutan", 15), { kind: "ASSIGNMENT", title: "Latihan Pembuktian Soal OSN", minutes: 60, instructions: "Tuliskan langkah pembuktian lengkap untuk dua soal kombinatorika dan satu soal keterbagian modulo.", rubric: [["Ketepatan Logika", "Setiap langkah transisi matematis valid", 15], ["Kejelasan Penulisan", "Notasi rapi dan kasus uji dasar dijelaskan", 10]] }] },
    ],
  },
  {
    slug: "komunikasi-profesional-presentasi-dan-kesiapan-kerja-smk",
    title: "Komunikasi Profesional, Presentasi & Kesiapan Kerja SMK",
    subtitle: "Etika PKL/Magang, penyusunan CV pelajar, dan presentasi proyek kejuruan (Akses Gratis)",
    category: "kejuruan-smk-dan-keterampilan",
    level: "ALL_LEVELS",
    educationLevels: ["SMA"],
    access: "FREE",
    featured: true,
    instructors: [2, 0],
    description: "Modul gratis khusus siswa SMK & SMA yang mempersiapkan Praktik Kerja Lapangan (PKL), lomba LKS, presentasi proyek kejuruan, wawancara beasiswa, dan portofolio keterampilan.",
    outcomes: ["Menyusun CV dan portofolio proyek kejuruan SMK yang rapi", "Menguasai teknik presentasi dan tanya-jawab saat sidang PKL/LKS", "Memahami etika komunikasi kerja dan kolaborasi tim"],
    prerequisites: ["Tidak ada prasyarat khusus"],
    sections: [
      { title: "Kesiapan PKL & Portofolio SMK", items: [vid("Menyusun portofolio proyek dan CV pertama bagi siswa SMK", 9, true), vid("Etika komunikasi di tempat PKL dan dunia kerja", 10)] },
      { title: "Public Speaking & Presentasi Lomba", items: [vid("Struktur slide presentasi 5 menit untuk LKS dan lomba pelajar", 11), { kind: "PDF", title: "Template CV Siswa SMK & Checklist PKL", minutes: 10, heading: "Panduan Siap PKL Siswa SMK", points: ["Format CV satu halaman untuk pelajar SMK", "Daftar pertanyaan umum wawancara PKL", "Checklist persiapan presentasi proyek"] }] },
    ],
  },
];

export const REVIEW_LINES: [number, string][] = [
  [5, "Penjelasannya sangat runtut dan mudah diikuti untuk belajar mandiri di rumah."],
  [5, "Pembahasan konsep dasarnya jelas sekali, tidak sekadar menghafal rumus. Latihan soalnya pas dengan ujian di sekolah."],
  [4, "Materinya terstruktur per bab dengan video singkat yang langsung ke inti pembahasan."],
  [5, "Sangat membantu persiapan SNBT dan ulangan harian. Terima kasih kakak mentor dan pengajar!"],
  [4, "Rangkuman PDF dan kuis di akhir bab sangat membantu mengecek pemahaman sebelum ujian."],
  [5, "Akhirnya paham konsep yang selama ini terasa sulit di kelas. Penjelasannya sabar dan kontekstual."],
];

export const QA_THREADS: { title: string; body: string; answer: string }[] = [
  { title: "Apakah rangkuman materi tersedia dalam format PDF?", body: "Saya ingin mencetak ringkasan rumus dan latihan soal untuk belajar tanpa layar. Apakah bisa diunduh?", answer: "Tentu, materi bertipe PDF pada bab latihan dapat langsung dibuka dan diunduh sebagai pendamping belajar." },
  { title: "Bagaimana urutan belajar yang disarankan untuk persiapan ujian?", body: "Apakah lebih baik langsung mengerjakan kuis atau menonton seluruh video terlebih dahulu?", answer: "Disarankan menonton video konsep inti di tiap bab terlebih dahulu, mencatat poin penting, lalu langsung menguji pemahaman lewat kuis." },
  { title: "Apakah siswa yang belum berlangganan tetap bisa menonton materi gratis?", body: "Jika paket bulanan saya belum aktif, materi mana saja yang masih terbuka?", answer: "Seluruh modul berlabel Gratis serta video bertanda Preview pada modul berbayar tetap dapat diakses kapan saja." },
];
