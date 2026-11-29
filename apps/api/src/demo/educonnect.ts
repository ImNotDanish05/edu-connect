import type { EducationLevel, InterestTag, MentorDeliveryMode } from "@open-lms/types";
import { newId } from "../core/ids";
import { db } from "../db/kysely";
import { WIB_OFFSET_MS } from "../domain/mentor-slots";
import { hashPassword } from "../security/passwords";

const DAY = 86_400_000;
const HOUR = 3_600_000;

interface DemoMentorSeed {
  email: string;
  username: string;
  displayName: string;
  headline: string;
  bio: string;
  institution: string;
  major: string;
  isUndipPartner: boolean;
  deliveryMode: MentorDeliveryMode;
  specialties: string[];
  interests: InterestTag[];
  educationLevels: EducationLevel[];
  sessionMinutes: 30 | 45 | 60 | 90;
  sessionsCompleted: number;
  availability: { weekday: number; startMinute: number; endMinute: number }[];
}

const DEMO_MENTORS: DemoMentorSeed[] = [
  {
    email: "rizky.pratama@example.com",
    username: "rizky-pratama",
    displayName: "Rizky Pratama",
    headline: "Mahasiswa Berprestasi FEB UNDIP · Ekonomi SMA & Penalaran SNBT",
    bio: "Berpengalaman 3 tahun membimbing siswa SMA & SMK untuk persiapan UTBK-SNBT serta Olimpiade Ekonomi tingkat nasional. Fokus pada pemahaman konsep dan strategi waktu ujian.",
    institution: "FEB Universitas Diponegoro (UNDIP)",
    major: "S1 Ekonomi Pembangunan",
    isUndipPartner: true,
    deliveryMode: "HYBRID",
    specialties: ["Ekonomi SMA", "Persiapan SNBT", "Olimpiade Ekonomi", "IPS & Soshum"],
    interests: ["ekonomi", "persiapan-snbt", "olimpiade", "matematika", "beasiswa"],
    educationLevels: ["SMA"],
    sessionMinutes: 60,
    sessionsCompleted: 48,
    availability: [
      { weekday: 1, startMinute: 960, endMinute: 1200 },
      { weekday: 3, startMinute: 960, endMinute: 1200 },
      { weekday: 6, startMinute: 540, endMinute: 780 },
    ],
  },
  {
    email: "bagas.wicaksono@example.com",
    username: "bagas-wicaksono",
    displayName: "Bagas Wicaksono",
    headline: "Tutor Matematika FSM UNDIP · Matematika SMP/SMA & Kuantitatif SNBT",
    bio: "Membantu siswa SMP dan SMA/SMK menaklukkan aljabar, geometri, kalkulus dasar, serta soal Penalaran Kuantitatif UTBK-SNBT dengan pendekatan langkah demi langkah.",
    institution: "FSM Universitas Diponegoro (UNDIP)",
    major: "S1 Matematika",
    isUndipPartner: true,
    deliveryMode: "HYBRID",
    specialties: ["Matematika SMP", "Matematika SMA", "Penalaran Kuantitatif SNBT"],
    interests: ["matematika", "persiapan-snbt", "olimpiade", "fisika"],
    educationLevels: ["SMP", "SMA"],
    sessionMinutes: 60,
    sessionsCompleted: 36,
    availability: [
      { weekday: 2, startMinute: 960, endMinute: 1200 },
      { weekday: 4, startMinute: 960, endMinute: 1200 },
      { weekday: 0, startMinute: 600, endMinute: 840 },
    ],
  },
  {
    email: "citra.lestari@example.com",
    username: "citra-lestari",
    displayName: "Citra Lestari",
    headline: "Tutor Bahasa Inggris, Literasi & Public Speaking · FIB UNDIP",
    bio: "Mendampingi siswa SD, SMP, dan SMA/SMK meningkatkan literasi Bahasa Inggris & Indonesia, penulisan esai pelajar, dan kepercayaan diri presentasi.",
    institution: "FIB Universitas Diponegoro (UNDIP)",
    major: "S1 Sastra Inggris",
    isUndipPartner: true,
    deliveryMode: "HYBRID",
    specialties: ["Bahasa Inggris", "Literasi SNBT", "Public Speaking", "Kejuruan SMK"],
    interests: ["bahasa-inggris", "bahasa-indonesia", "public-speaking", "beasiswa", "kejuruan-smk"],
    educationLevels: ["SD", "SMP", "SMA"],
    sessionMinutes: 60,
    sessionsCompleted: 29,
    availability: [
      { weekday: 1, startMinute: 1140, endMinute: 1320 },
      { weekday: 5, startMinute: 960, endMinute: 1200 },
    ],
  },
  {
    email: "fajar.nugroho@example.com",
    username: "fajar-nugroho",
    displayName: "Fajar Nugroho",
    headline: "Mentor Teknik & Fisika · FT UNDIP (SMP, SMA & Kejuruan SMK)",
    bio: "Berfokus membimbing siswa SMP pada IPA Terpadu serta siswa SMA & SMK pada Fisika kontekstual, kesiapan PKL, dan persiapan LKS kejuruan.",
    institution: "FT Universitas Diponegoro (UNDIP)",
    major: "S1 Teknik Elektro",
    isUndipPartner: true,
    deliveryMode: "HYBRID",
    specialties: ["Fisika SMA", "IPA Terpadu SMP", "Kejuruan SMK"],
    interests: ["fisika", "ipa-terpadu", "kejuruan-smk", "matematika"],
    educationLevels: ["SMP", "SMA"],
    sessionMinutes: 60,
    sessionsCompleted: 22,
    availability: [
      { weekday: 3, startMinute: 1080, endMinute: 1260 },
      { weekday: 6, startMinute: 840, endMinute: 1080 },
    ],
  },
  {
    email: "salsa.permata@example.com",
    username: "salsa-permata",
    displayName: "Salsa Permata",
    headline: "Relawan Pengajar SD & SMP · Psikologi Pendidikan UNDIP",
    bio: "Sabar dan interaktif mendampingi siswa SD dan SMP membangun kebiasaan belajar mandiri, memahami IPAS SD, Matematika Dasar, dan IPS Terpadu.",
    institution: "Fakultas Psikologi Universitas Diponegoro (UNDIP)",
    major: "S1 Psikologi",
    isUndipPartner: true,
    deliveryMode: "HYBRID",
    specialties: ["IPAS SD", "Matematika Dasar SD", "IPS Terpadu SMP"],
    interests: ["ipas-sd", "matematika", "ips-soshum", "bahasa-indonesia"],
    educationLevels: ["SD", "SMP"],
    sessionMinutes: 45,
    sessionsCompleted: 41,
    availability: [
      { weekday: 2, startMinute: 900, endMinute: 1125 },
      { weekday: 4, startMinute: 900, endMinute: 1125 },
      { weekday: 6, startMinute: 540, endMinute: 765 },
    ],
  },
  {
    email: "alya.maharani@example.com",
    username: "alya-maharani",
    displayName: "Alya Maharani",
    headline: "Mahasiswi FMIPA ITB · Kimia SMA, Olimpiade Sains & UTBK-SNBT",
    bio: "Membantu siswa SMA memahami Kimia kontekstual, stoikiometri, dan persiapan Olimpiade Sains Nasional tanpa hafalan mekanis (sesi daring).",
    institution: "FMIPA Institut Teknologi Bandung (ITB)",
    major: "S1 Kimia",
    isUndipPartner: false,
    deliveryMode: "ONLINE",
    specialties: ["Kimia SMA", "Olimpiade Sains", "Persiapan SNBT"],
    interests: ["kimia", "olimpiade", "persiapan-snbt", "beasiswa"],
    educationLevels: ["SMA"],
    sessionMinutes: 60,
    sessionsCompleted: 34,
    availability: [
      { weekday: 2, startMinute: 990, endMinute: 1230 },
      { weekday: 0, startMinute: 600, endMinute: 840 },
    ],
  },
  {
    email: "nadira.kusuma@example.com",
    username: "nadira-kusuma",
    displayName: "Nadira Kusuma",
    headline: "Mahasiswi FK UI · Biologi SMA, IPA SMP & Olimpiade Biologi",
    bio: "Spesialis pendampingan Biologi SMA, IPA Terpadu SMP, dan pembinaan OSN Biologi secara daring untuk siswa target rumpun Kesehatan/Kedokteran.",
    institution: "Fakultas Kedokteran Universitas Indonesia (UI)",
    major: "S1 Pendidikan Dokter",
    isUndipPartner: false,
    deliveryMode: "ONLINE",
    specialties: ["Biologi SMA", "IPA Terpadu SMP", "Olimpiade Biologi"],
    interests: ["biologi", "ipa-terpadu", "persiapan-snbt", "olimpiade"],
    educationLevels: ["SMP", "SMA"],
    sessionMinutes: 60,
    sessionsCompleted: 54,
    availability: [
      { weekday: 3, startMinute: 1140, endMinute: 1320 },
      { weekday: 6, startMinute: 900, endMinute: 1140 },
    ],
  },
];

function nextWibTimestamp(weekday: number, hourWib: number, daysAheadMin: number): Date {
  const now = new Date();
  const wibNow = new Date(now.getTime() + WIB_OFFSET_MS);
  const baseMidnightUtc = Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate()) - WIB_OFFSET_MS;
  for (let d = daysAheadMin; d <= daysAheadMin + 14; d++) {
    const dayStart = baseMidnightUtc + d * DAY;
    const wd = new Date(dayStart + WIB_OFFSET_MS).getUTCDay();
    if (wd === weekday) return new Date(dayStart + hourWib * HOUR);
  }
  return new Date(baseMidnightUtc + (daysAheadMin + 1) * DAY + hourWib * HOUR);
}

/**
 * Ensures all 4 EduConnect demo accounts (Admin, Subscribed Student, Free Student, Mentor),
 * 7 mentors (5 UNDIP HYBRID + 2 external ONLINE), and 10 SD–SMA/SMK opportunities exist.
 */
export async function seedEduConnect(adminId: string, sharedPassword?: string): Promise<void> {
  const now = Date.now();
  const adminRow = await db.selectFrom("users").select("password_hash").where("id", "=", adminId).executeTakeFirst();
  const passwordHash = adminRow?.password_hash ?? (await hashPassword(sharedPassword || "EduConnectDemo!2026"));

  async function ensureUser(opts: {
    email: string;
    username: string;
    displayName: string;
    role: "LEARNER" | "INSTRUCTOR";
    headline?: string;
    bio?: string;
    educationLevel?: EducationLevel | null;
    gradeYear?: number | null;
    interests?: InterestTag[];
    learningGoals?: string | null;
  }): Promise<string> {
    const existing = await db.selectFrom("users").select(["id"]).where("email", "=", opts.email).executeTakeFirst();
    if (existing) {
      await db
        .updateTable("users")
        .set({
          display_name: opts.displayName,
          role: opts.role,
          preferred_currency: "IDR",
          ...(opts.headline !== undefined ? { headline: opts.headline } : {}),
          ...(opts.bio !== undefined ? { bio: opts.bio } : {}),
          ...(opts.educationLevel !== undefined ? { education_level: opts.educationLevel } : {}),
          ...(opts.gradeYear !== undefined ? { grade_year: opts.gradeYear } : {}),
          ...(opts.interests !== undefined ? { interests: opts.interests } : {}),
          ...(opts.learningGoals !== undefined ? { learning_goals: opts.learningGoals } : {}),
        })
        .where("id", "=", existing.id)
        .execute();
      return existing.id;
    }

    const id = newId();
    await db
      .insertInto("users")
      .values({
        id,
        email: opts.email,
        username: opts.username,
        display_name: opts.displayName,
        password_hash: passwordHash,
        role: opts.role,
        status: "ACTIVE",
        email_verified_at: new Date(),
        preferred_currency: "IDR",
        headline: opts.headline ?? null,
        bio: opts.bio ?? null,
        education_level: opts.educationLevel ?? null,
        grade_year: opts.gradeYear ?? null,
        interests: opts.interests ?? [],
        learning_goals: opts.learningGoals ?? null,
      })
      .execute();
    return id;
  }

  // 1. Subscribed Student: Nadia Putri (SMA Kelas 11, Rp125rb/bln active)
  const nadiaId = await ensureUser({
    email: "nadia.putri@example.com",
    username: "nadia-putri",
    displayName: "Nadia Putri",
    role: "LEARNER",
    headline: "Siswa Kelas 11 SMA · Target SNBT & Olimpiade Ekonomi",
    educationLevel: "SMA",
    gradeYear: 11,
    interests: ["matematika", "ekonomi", "persiapan-snbt", "olimpiade", "beasiswa"],
    learningGoals: "Lolos SNBT FEB UNDIP dan meraih medali Olimpiade Ekonomi SMA",
  });

  // 2. Free / Unsubscribed Student: Budi Santoso (SMP Kelas 8, no active subscription)
  await ensureUser({
    email: "budi.santoso@example.com",
    username: "budi-santoso",
    displayName: "Budi Santoso",
    role: "LEARNER",
    headline: "Siswa Kelas 8 SMP · Minat Matematika & IPA Terpadu",
    educationLevel: "SMP",
    gradeYear: 8,
    interests: ["matematika", "ipa-terpadu", "olimpiade", "bahasa-inggris"],
    learningGoals: "Memantapkan aljabar & IPA Terpadu SMP untuk persiapan OSN kabupaten",
  });

  // Ensure Nadia has an active Rp125.000/month subscription on the All-Access plan
  const plan = await db.selectFrom("plans").select("id").where("slug", "=", "all-access").executeTakeFirst();
  const planMonthPrice = plan
    ? await db
        .selectFrom("prices")
        .select(["id", "amount_minor"])
        .where("sellable_type", "=", "PLAN")
        .where("sellable_id", "=", plan.id)
        .where("currency", "=", "IDR")
        .where("interval", "=", "MONTH")
        .where("active", "=", true)
        .executeTakeFirst()
    : undefined;

  if (plan && planMonthPrice) {
    const existingSub = await db
      .selectFrom("subscriptions")
      .select("id")
      .where("user_id", "=", nadiaId)
      .where("status", "in", ["ACTIVE", "TRIALING"])
      .executeTakeFirst();
    if (!existingSub) {
      await db
        .insertInto("subscriptions")
        .values({
          id: newId(),
          user_id: nadiaId,
          plan_id: plan.id,
          price_id: planMonthPrice.id,
          gateway: "STRIPE",
          gateway_subscription_ref: `sub_demo_nadia_${Date.now()}`,
          status: "ACTIVE",
          currency: "IDR",
          amount_minor: planMonthPrice.amount_minor,
          interval: "MONTH",
          current_period_start: new Date(now - 5 * DAY),
          current_period_end: new Date(now + 25 * DAY),
        })
        .execute();
    }
  }

  // 3. Mentors (5 UNDIP HYBRID + 2 partner ONLINE)
  const mentorIdByUsername = new Map<string, string>();
  for (const m of DEMO_MENTORS) {
    const userId = await ensureUser({
      email: m.email,
      username: m.username,
      displayName: m.displayName,
      role: "INSTRUCTOR",
      headline: m.headline,
      bio: m.bio,
    });

    const existingMentor = await db.selectFrom("mentor_profiles").select("id").where("user_id", "=", userId).executeTakeFirst();
    let mentorId = existingMentor?.id;
    if (mentorId) {
      await db
        .updateTable("mentor_profiles")
        .set({
          headline: m.headline,
          bio: m.bio,
          institution: m.institution,
          major: m.major,
          is_undip_partner: m.isUndipPartner,
          delivery_mode: m.deliveryMode,
          specialties: m.specialties,
          interests: m.interests,
          education_levels: m.educationLevels,
          session_minutes: m.sessionMinutes,
          price_per_session: 0,
          is_verified: true,
          is_active: true,
        })
        .where("id", "=", mentorId)
        .execute();
    } else {
      mentorId = newId();
      await db
        .insertInto("mentor_profiles")
        .values({
          id: mentorId,
          user_id: userId,
          headline: m.headline,
          bio: m.bio,
          institution: m.institution,
          major: m.major,
          is_undip_partner: m.isUndipPartner,
          delivery_mode: m.deliveryMode,
          specialties: m.specialties,
          interests: m.interests,
          education_levels: m.educationLevels,
          session_minutes: m.sessionMinutes,
          price_per_session: 0,
          is_verified: true,
          verified_at: new Date(now - 20 * DAY),
          verified_by: adminId,
          is_active: true,
          sessions_completed: m.sessionsCompleted,
        })
        .execute();
    }
    mentorIdByUsername.set(m.username, mentorId);

    const existingAvail = await db.selectFrom("mentor_availability").select("id").where("mentor_id", "=", mentorId).limit(1).executeTakeFirst();
    if (!existingAvail) {
      await db
        .insertInto("mentor_availability")
        .values(
          m.availability.map((av) => ({
            id: newId(),
            mentor_id: mentorId!,
            weekday: av.weekday,
            start_minute: av.startMinute,
            end_minute: av.endMinute,
          })),
        )
        .execute();
    }
  }

  // Seed Nadia's demo mentoring sessions if none exist yet (1 COMPLETED + 1 CONFIRMED + 1 PENDING for Rizky)
  const nadiaSessionCount = await db
    .selectFrom("mentor_sessions")
    .select("id")
    .where("student_id", "=", nadiaId)
    .limit(1)
    .executeTakeFirst();

  const rizkyId = mentorIdByUsername.get("rizky-pratama");
  const bagasId = mentorIdByUsername.get("bagas-wicaksono");
  if (!nadiaSessionCount && rizkyId && bagasId) {
    await db
      .insertInto("mentor_sessions")
      .values([
        {
          id: newId(),
          mentor_id: rizkyId,
          student_id: nadiaId,
          scheduled_at: new Date(now - 3 * DAY),
          duration_minutes: 60,
          delivery_mode: "ONLINE",
          topic: "Bedah Soal Keseimbangan Pasar & Elastisitas Ekonomi SMA",
          message: "Ingin membahas 5 soal HOTS persiapan ulangan ekonomi kelas 11.",
          status: "COMPLETED",
          compatibility_score: 96,
          meeting_url: "https://meet.google.com/edu-demo-done",
          responded_at: new Date(now - 4 * DAY),
          completed_at: new Date(now - 3 * DAY + HOUR),
        },
        {
          id: newId(),
          mentor_id: bagasId,
          student_id: nadiaId,
          scheduled_at: nextWibTimestamp(2, 16, 2),
          duration_minutes: 60,
          delivery_mode: "ONLINE",
          topic: "Review Strategi Penalaran Kuantitatif SNBT",
          message: "Fokus pada soal kecukupan data P vs Q.",
          status: "CONFIRMED",
          compatibility_score: 88,
          meeting_url: "https://meet.google.com/edu-demo-snbt",
          responded_at: new Date(now - 1 * DAY),
        },
        {
          id: newId(),
          mentor_id: rizkyId,
          student_id: nadiaId,
          scheduled_at: nextWibTimestamp(3, 17, 3),
          duration_minutes: 60,
          delivery_mode: "ONLINE",
          topic: "Persiapan Pembinaan OSN Ekonomi Kabupaten",
          message: "Mohon arahan materi prioritas untuk OSN-K bulan depan.",
          status: "PENDING",
          compatibility_score: 96,
          meeting_url: null,
        },
      ])
      .execute();
  }

  // 4. 10 Opportunities strictly SD–SMA/SMK (9 active + 1 expired)
  const opportunities = [
    {
      slug: "kompetisi-ekonomi-nasional-feb-undip-2026",
      kind: "COMPETITION" as const,
      title: "Kompetisi Ekonomi & Olimpiade Pelajar FEB UNDIP 2026",
      organizer: "FEB Universitas Diponegoro",
      summary: "Olimpiade ekonomi dan studi kasus pelajar tingkat nasional untuk siswa SMA/SMK sederajat dengan total hadiah Rp25.000.000.",
      description: "Kompetisi tahunan bagi siswa SMA/SMK/MA se-Indonesia untuk menguji pemahaman ekonomi mikro-makro dan analisis isu pembangunan. Babak penyisihan dilaksanakan daring, sedangkan finalis diundang ke Kampus FEB UNDIP Semarang.",
      requirements: ["Siswa aktif SMA / SMK / MA kelas 10, 11, atau 12", "Tim berisi 2–3 siswa dari sekolah yang sama", "Melampirkan kartu pelajar aktif"],
      benefits: ["Total uang pembinaan Rp25.000.000 + Trofi FEB UNDIP", "Sertifikat nasional Puspresnas/SNBP friendly", "Sesi mentoring bersama mahasiswa berprestasi FEB UNDIP"],
      educationLevels: ["SMA"] as EducationLevel[],
      tags: ["Ekonomi", "Olimpiade", "FEB UNDIP"],
      location: "Hybrid (Online & Semarang)",
      registrationUrl: "https://feb.undip.ac.id",
      sourceUrl: "https://feb.undip.ac.id",
      opensAt: new Date(now - 20 * DAY),
      deadlineAt: new Date(now + 18 * HOUR),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 142,
    },
    {
      slug: "beasiswa-indonesia-maju-persiapan-sma-2026",
      kind: "SCHOLARSHIP" as const,
      title: "Beasiswa Indonesia Maju Program Persiapan SMA/SMK 2026",
      organizer: "Pusat Layanan Pembiayaan Pendidikan",
      summary: "Beasiswa pembinaan akademik, modul persiapan ujian, dan pendampingan prestasi bagi siswa SMA/SMK berprestasi kelas 11.",
      description: "Program pembinaan terpadu bagi siswa SMA/SMK/MA yang memiliki rekam jejak prestasi di bidang sains, riset, vokasi, atau seni agar siap melanjutkan studi ke perguruan tinggi terbaik.",
      requirements: ["Siswa aktif kelas 11 SMA / SMK / MA", "Memiliki prestasi lomba tingkat kabupaten/provinsi/nasional", "Rekomendasi kepala sekolah"],
      benefits: ["Dana pembinaan pendidikan & akses kursus persiapan", "Pendampingan mentor akademik terkurasi", "Sertifikat program pembinaan nasional"],
      educationLevels: ["SMA"] as EducationLevel[],
      tags: ["Beasiswa", "Persiapan SNBT", "SMA/SMK"],
      location: "Online (Seluruh Indonesia)",
      registrationUrl: "https://beasiswa.kemdikbud.go.id",
      sourceUrl: "https://beasiswa.kemdikbud.go.id",
      opensAt: new Date(now - 15 * DAY),
      deadlineAt: new Date(now + 4 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 289,
    },
    {
      slug: "olimpiade-sains-nasional-sd-smp-sma-2026",
      kind: "COMPETITION" as const,
      title: "Simulasi & Seleksi Olimpiade Sains Pelajar (OSN) SD–SMA 2026",
      organizer: "Pusat Prestasi Sains Muda Indonesia",
      summary: "Kompetisi bertingkat bidang Matematika, IPAS SD, IPA/IPS SMP, serta Fisika-Kimia-Biologi-Ekonomi SMA secara daring.",
      description: "Ajang pemanasan menuju Olimpiade Sains Nasional (OSN) dengan soal-soal terkurasi sesuai Kurikulum Merdeka untuk jenjang SD, SMP, dan SMA/SMK.",
      requirements: ["Terbuka untuk pelajar SD (kelas 4–6), SMP (kelas 7–9), dan SMA/SMK (kelas 10–12)", "Memilih maksimal 2 bidang lomba"],
      benefits: ["Medali Emas, Perak, Perunggu & Piagam Nasional", "Pembahasan soal lengkap PDF & Video", "Akses kelas pembinaan lanjutan"],
      educationLevels: ["SD", "SMP", "SMA"] as EducationLevel[],
      tags: ["Matematika", "IPAS", "OSN", "Olimpiade"],
      location: "Online",
      registrationUrl: "https://pusatprestasinasional.kemdikbud.go.id",
      sourceUrl: "https://pusatprestasinasional.kemdikbud.go.id",
      opensAt: new Date(now - 10 * DAY),
      deadlineAt: new Date(now + 6 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 198,
    },
    {
      slug: "lomba-kompetensi-siswa-lks-smk-nasional-2026",
      kind: "COMPETITION" as const,
      title: "Lomba Kompetensi Siswa (LKS) SMK Tingkat Nasional 2026",
      organizer: "Direktorat Pembinaan SMK",
      summary: "Ajang unjuk keterampilan kejuruan, presentasi proyek vokasi, dan kesiapan industri bagi siswa SMK seluruh Indonesia.",
      description: "LKS SMK menguji keterampilan praktik kejuruan sekaligus kemampuan presentasi dan pemecahan masalah nyata bersama mentor industri dan akademisi.",
      requirements: ["Siswa aktif SMK kelas 10–12", "Perwakilan sekolah atau gugus kompetensi daerah"],
      benefits: ["Sertifikat kompetensi berstandar industri", "Hadiah pembinaan & kesempatan magang mitra industri"],
      educationLevels: ["SMA"] as EducationLevel[],
      tags: ["SMK", "Kejuruan", "LKS"],
      location: "Semarang & Online",
      registrationUrl: "https://pusatprestasinasional.kemdikbud.go.id",
      sourceUrl: null,
      opensAt: new Date(now - 8 * DAY),
      deadlineAt: new Date(now + 12 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 112,
    },
    {
      slug: "beasiswa-prestasi-pelajar-cahaya-bangsa-2026",
      kind: "SCHOLARSHIP" as const,
      title: "Beasiswa Prestasi Pelajar Cahaya Bangsa (SD, SMP & SMA)",
      organizer: "Yayasan Cahaya Pendidikan Nusantara",
      summary: "Dukungan biaya sekolah, paket buku penunjang, dan kuota belajar untuk siswa SD, SMP, dan SMA/SMK.",
      description: "Program Beasiswa Cahaya Bangsa mendukung siswa SD, SMP, dan SMA/SMK di seluruh provinsi Indonesia agar tetap fokus meraih prestasi akademik maupun non-akademik.",
      requirements: ["Siswa aktif jenjang SD, SMP, atau SMA/SMK sederajat", "Surat rekomendasi dari guru atau wali kelas"],
      benefits: ["Bantuan biaya pendidikan Rp3.000.000 / semester", "Paket buku pelajaran & kuota belajar bulanan"],
      educationLevels: ["SD", "SMP", "SMA"] as EducationLevel[],
      tags: ["Beasiswa", "SD", "SMP", "SMA"],
      location: "Online",
      registrationUrl: "https://kemdikbud.go.id",
      sourceUrl: "https://kemdikbud.go.id",
      opensAt: new Date(now - 7 * DAY),
      deadlineAt: new Date(now + 15 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 164,
    },
    {
      slug: "festival-lomba-seni-dan-literasi-fls2n-pelajar-2026",
      kind: "COMPETITION" as const,
      title: "Festival Lomba Seni & Literasi Pelajar (FLS2N) SD–SMA 2026",
      organizer: "Balai Pengembangan Talenta Indonesia",
      summary: "Kompetisi membaca puisi, mendongeng, cipta cerpen, dan public speaking untuk siswa SD, SMP, dan SMA/SMK.",
      description: "Wadah ekspresi kreativitas berbahasa dan seni pertunjukan bagi pelajar SD, SMP, dan SMA/SMK dari seluruh daerah.",
      requirements: ["Pelajar aktif SD, SMP, atau SMA/SMK", "Karya orisinal sesuai tema literasi Nusantara"],
      benefits: ["Trofi & piagam prestasi nasional", "Uang pembinaan bakat literasi"],
      educationLevels: ["SD", "SMP", "SMA"] as EducationLevel[],
      tags: ["Literasi", "Public Speaking", "FLS2N"],
      location: "Online & Regional",
      registrationUrl: "https://pusatprestasinasional.kemdikbud.go.id",
      sourceUrl: null,
      opensAt: new Date(now - 5 * DAY),
      deadlineAt: new Date(now + 21 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 87,
    },
    {
      slug: "beasiswa-pelajar-berprestasi-jawa-tengah-2026",
      kind: "SCHOLARSHIP" as const,
      title: "Beasiswa Pelajar Berprestasi Jawa Tengah (SMP & SMA/SMK)",
      organizer: "Forum Peduli Pendidikan Jawa Tengah",
      summary: "Bantuan perlengkapan belajar dan dana penunjang sekolah bagi siswa SMP dan SMA/SMK berprestasi di Jawa Tengah.",
      description: "Menghadirkan bantuan dana pendidikan semesteran beserta akses mentoring rutin bersama mahasiswa relawan di Semarang dan sekitarnya.",
      requirements: ["Berdomisili atau bersekolah di Jawa Tengah (SMP/SMA/SMK)", "Nilai rata-rata rapor minimal 80"],
      benefits: ["Dana bantuan sekolah Rp1.500.000 / semester", "Pendampingan belajar 1-on-1"],
      educationLevels: ["SMP", "SMA"] as EducationLevel[],
      tags: ["Beasiswa", "SMP", "SMA/SMK", "Jawa Tengah"],
      location: "Semarang & Jawa Tengah",
      registrationUrl: "https://pdk.jatengprov.go.id",
      sourceUrl: null,
      opensAt: new Date(now - 4 * DAY),
      deadlineAt: new Date(now + 26 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 74,
    },
    {
      slug: "olimpiade-matematika-dan-ipas-sd-semarang-2026",
      kind: "COMPETITION" as const,
      title: "Olimpiade Matematika & IPAS Ceria Tingkat SD 2026",
      organizer: "Himpunan Mahasiswa Pendidikan & Sains",
      summary: "Lomba berhitung cepat, logika gambar, dan eksperimen IPAS menyenangkan untuk siswa SD kelas 3–6.",
      description: "Membiasakan adik-adik SD berani berkompetisi secara sehat dan menyukai Matematika serta IPAS melalui soal visual dan proyek mini.",
      requirements: ["Siswa SD/MI kelas 3–6", "Didampingi orang tua atau guru saat pendaftaran"],
      benefits: ["Medali & sertifikat peserta", "Goodie bag alat tulis edukatif"],
      educationLevels: ["SD"] as EducationLevel[],
      tags: ["SD", "Matematika", "IPAS"],
      location: "Hybrid (Semarang & Online)",
      registrationUrl: "https://undip.ac.id",
      sourceUrl: null,
      opensAt: new Date(now - 3 * DAY),
      deadlineAt: new Date(now + 32 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 55,
    },
    {
      slug: "kompetisi-kewirausahaan-muda-sma-smk-2026",
      kind: "COMPETITION" as const,
      title: "Kompetisi Ide Bisnis & Kewirausahaan Pelajar SMA/SMK 2026",
      organizer: "Inkubator Wirausaha Pelajar Nusantara",
      summary: "Lomba penyusunan ide produk kreatif dan presentasi bisnis sosial untuk siswa SMA dan SMK.",
      description: "Mengajak siswa SMA dan SMK merancang ide usaha kreatif berdampak sosial dengan bimbingan mentor ekonomi dan manajemen.",
      requirements: ["Tim 2–3 siswa SMA/SMK", "Mengumpulkan ringkasan ide usaha 3 halaman"],
      benefits: ["Dana pembinaan proyek Rp10.000.000", "Mentoring presentasi pitch deck pelajar"],
      educationLevels: ["SMA"] as EducationLevel[],
      tags: ["Kewirausahaan", "SMK", "SMA"],
      location: "Online",
      registrationUrl: "https://undip.ac.id",
      sourceUrl: null,
      opensAt: new Date(now - 2 * DAY),
      deadlineAt: new Date(now + 40 * DAY),
      isVerified: false,
      status: "PUBLISHED" as const,
      saveCount: 41,
    },
    {
      slug: "beasiswa-literasi-sd-smp-gelombang-1-2026",
      kind: "SCHOLARSHIP" as const,
      title: "Beasiswa Literasi Buku & Alat Tulis SD–SMP (Gelombang 1)",
      organizer: "Gerakan Pelajar Membaca",
      summary: "Contoh peluang yang sudah melewati tenggat waktu (otomatis tersembunyi dari katalog publik).",
      description: "Peluang ini disiapkan untuk membuktikan filter otomatis bahwa peluang kedaluwarsa tidak muncul di katalog aktif.",
      requirements: ["Siswa aktif SD/SMP"],
      benefits: ["Paket buku bacaan"],
      educationLevels: ["SD", "SMP"] as EducationLevel[],
      tags: ["Beasiswa", "Literasi"],
      location: "Online",
      registrationUrl: "https://kemdikbud.go.id",
      sourceUrl: null,
      opensAt: new Date(now - 35 * DAY),
      deadlineAt: new Date(now - 2 * DAY),
      isVerified: true,
      status: "PUBLISHED" as const,
      saveCount: 19,
    },
  ];

  const oppIds: string[] = [];
  for (const o of opportunities) {
    const existing = await db.selectFrom("opportunities").select("id").where("slug", "=", o.slug).executeTakeFirst();
    if (existing) {
      await db
        .updateTable("opportunities")
        .set({
          kind: o.kind,
          title: o.title,
          organizer: o.organizer,
          summary: o.summary,
          description: o.description,
          requirements: o.requirements,
          benefits: o.benefits,
          education_levels: o.educationLevels,
          tags: o.tags,
          location: o.location,
          registration_url: o.registrationUrl,
          source_url: o.sourceUrl,
          opens_at: o.opensAt,
          deadline_at: o.deadlineAt,
          is_verified: o.isVerified,
          status: o.status,
        })
        .where("id", "=", existing.id)
        .execute();
      oppIds.push(existing.id);
    } else {
      const id = newId();
      await db
        .insertInto("opportunities")
        .values({
          id,
          slug: o.slug,
          kind: o.kind,
          title: o.title,
          organizer: o.organizer,
          summary: o.summary,
          description: o.description,
          requirements: o.requirements,
          benefits: o.benefits,
          education_levels: o.educationLevels,
          tags: o.tags,
          location: o.location,
          registration_url: o.registrationUrl,
          source_url: o.sourceUrl,
          opens_at: o.opensAt,
          deadline_at: o.deadlineAt,
          is_verified: o.isVerified,
          verified_at: o.isVerified ? new Date(now - 5 * DAY) : null,
          verified_by: o.isVerified ? adminId : null,
          status: o.status,
          save_count: o.saveCount,
          created_by: adminId,
        })
        .execute();
      oppIds.push(id);
    }
  }

  // Save 3 opportunities for Nadia Putri if she has none saved yet
  const nadiaSaved = await db.selectFrom("saved_opportunities").select("opportunity_id").where("user_id", "=", nadiaId).limit(1).executeTakeFirst();
  if (!nadiaSaved && oppIds.length >= 3) {
    await db
      .insertInto("saved_opportunities")
      .values([
        { user_id: nadiaId, opportunity_id: oppIds[0]! },
        { user_id: nadiaId, opportunity_id: oppIds[1]! },
        { user_id: nadiaId, opportunity_id: oppIds[2]! },
      ])
      .onConflict((oc) => oc.columns(["user_id", "opportunity_id"]).doNothing())
      .execute();
  }
}
