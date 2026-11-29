import type { InterestTag, MentorAvailabilitySlot, MentorDetail, MentorSession, MentorSessionStatus, MentoringQuota } from "@open-lms/types";
import { requireActive, type Actor } from "../core/context";
import { withTransaction } from "../core/effects";
import { badRequest, conflict, forbidden, notFound } from "../core/errors";
import { newId } from "../core/ids";
import { computeCompatibility } from "../domain/mentor-match";
import { upcomingSlots, wibMonthRange } from "../domain/mentor-slots";
import { safeUrl } from "../domain/safe-url";
import { loadMedia, urlOf } from "../presenters/media.presenter";
import { presentMentorSessions, toMentorDetail } from "../presenters/mentor.presenter";
import { mentorRepo } from "../repositories/mentor.repository";
import { userRepo } from "../repositories/user.repository";

const MAX_PENDING_PER_STUDENT = 3;

export async function getMentoringQuota(userId: string): Promise<MentoringQuota> {
  const { start, end } = wibMonthRange();
  const [usedThisMonth, planQuota] = await Promise.all([
    mentorRepo.countMonthlyUsed(userId, start, end),
    mentorRepo.activePlanMentorQuota(userId),
  ]);
  return {
    usedThisMonth,
    monthlyLimit: planQuota.monthlyLimit,
    remainingThisMonth: Math.max(0, planQuota.monthlyLimit - usedThisMonth),
    hasActivePlan: planQuota.hasActivePlan,
  };
}

export async function myMentorProfile(actor: Actor): Promise<MentorDetail | null> {
  const row = await mentorRepo.findByUserId(actor.id);
  if (!row) return null;
  const [avail, media] = await Promise.all([mentorRepo.availabilityOf([row.id]), loadMedia([row.avatar_upload_id])]);
  return toMentorDetail(row, urlOf(media, row.avatar_upload_id, "thumb"), avail, null);
}

export async function listMySessions(
  actor: Actor,
  q: { as?: "student" | "mentor"; status?: MentorSessionStatus },
): Promise<MentorSession[]> {
  const rows = await mentorRepo.listSessions({
    userId: actor.id,
    as: q.as ?? "student",
    status: q.status,
  });
  return presentMentorSessions(rows, actor.id);
}

export async function requestSession(
  actor: Actor,
  input: { mentorId: string; scheduledAt: string; topic: string; message?: string | null },
): Promise<MentorSession> {
  requireActive(actor);
  const mentor = await mentorRepo.findById(input.mentorId);
  if (!mentor || !mentor.is_active) throw notFound("Mentor tidak ditemukan");
  if (mentor.user_id === actor.id) throw badRequest("Kamu tidak dapat memesan sesi dengan dirimu sendiri", "SELF_BOOKING");

  const now = new Date();
  const [availability, booked, pendingCount, student, quota] = await Promise.all([
    mentorRepo.availabilityOf([mentor.id]),
    mentorRepo.bookedTimestamps(mentor.id, now),
    mentorRepo.countPendingByStudent(actor.id),
    userRepo.findById(actor.id),
    getMentoringQuota(actor.id),
  ]);

  if (!quota.hasActivePlan) {
    throw forbidden(
      "Berlangganan Paket Belajar EduConnect (Rp125.000/bulan) untuk mengajukan sesi mentoring 1-on-1",
      "SUBSCRIPTION_REQUIRED",
    );
  }
  if (quota.remainingThisMonth <= 0) {
    throw conflict(
      `Kuota sesi mentoring bulan ini (${quota.monthlyLimit}×) telah habis. Kuota akan diperbarui pada bulan berikutnya.`,
      "MENTORING_QUOTA_EXCEEDED",
    );
  }

  if (pendingCount >= MAX_PENDING_PER_STUDENT) {
    throw conflict("Kamu memiliki terlalu banyak permintaan sesi yang masih menunggu konfirmasi (maksimal 3)", "TOO_MANY_PENDING");
  }

  const targetEpoch = Date.parse(input.scheduledAt);
  if (Number.isNaN(targetEpoch)) throw badRequest("Format waktu sesi tidak valid", "SLOT_UNAVAILABLE");

  const available = upcomingSlots(
    availability.map((a) => ({ weekday: a.weekday, startMinute: a.start_minute, endMinute: a.end_minute })),
    booked.map((b) => b.scheduled_at.toISOString()),
    now,
    { days: 14, minLeadHours: 12, minutes: mentor.session_minutes },
  );
  if (!available.some((s) => Date.parse(s.startsAt) === targetEpoch)) {
    throw conflict("Slot jadwal sudah tidak tersedia atau kurang dari 12 jam dari sekarang", "SLOT_UNAVAILABLE");
  }

  const compat = student
    ? computeCompatibility(
        {
          educationLevel: student.education_level,
          gradeYear: student.grade_year,
          interests: (student.interests ?? []) as InterestTag[],
          learningGoals: student.learning_goals,
        },
        {
          educationLevels: mentor.education_levels ?? [],
          interests: (mentor.interests ?? []) as InterestTag[],
          specialties: mentor.specialties ?? [],
          isVerified: mentor.is_verified,
        },
      )
    : null;

  const sessionId = newId();
  try {
    await mentorRepo.insertSession({
      id: sessionId,
      mentor_id: mentor.id,
      student_id: actor.id,
      scheduled_at: new Date(targetEpoch),
      duration_minutes: mentor.session_minutes,
      delivery_mode: "ONLINE",
      topic: input.topic.trim(),
      message: input.message?.trim() || null,
      status: "PENDING",
      compatibility_score: compat?.score ?? null,
    });
  } catch (err) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === "23505") {
      throw conflict("Slot jadwal ini baru saja dipesan oleh siswa lain", "SLOT_TAKEN");
    }
    throw err;
  }

  const created = await mentorRepo.findSessionById(sessionId);
  if (!created) throw notFound("Sesi tidak ditemukan");
  const [dto] = await presentMentorSessions([created], actor.id);
  return dto!;
}

export async function confirmSession(actor: Actor, sessionId: string, input: { meetingUrl: string }): Promise<MentorSession> {
  requireActive(actor);
  const existing = await mentorRepo.findSessionById(sessionId);
  if (!existing) throw notFound("Sesi tidak ditemukan");
  if (existing.mentor_user_id !== actor.id) throw forbidden("Hanya mentor terkait yang dapat mengonfirmasi sesi ini");

  const validUrl = safeUrl(input.meetingUrl);
  if (!validUrl) throw badRequest("Masukkan tautan pertemuan http/https yang valid (contoh: Google Meet / Zoom)", "URL_INVALID");

  const updated = await mentorRepo.updateSession(sessionId, ["PENDING"], {
    status: "CONFIRMED",
    meeting_url: validUrl,
    responded_at: new Date(),
  });
  if (!updated) throw conflict("Hanya sesi berstatus PENDING yang dapat dikonfirmasi", "INVALID_STATUS");

  const row = await mentorRepo.findSessionById(sessionId);
  const [dto] = await presentMentorSessions([row!], actor.id);
  return dto!;
}

export async function declineSession(actor: Actor, sessionId: string, input: { reason?: string | null }): Promise<MentorSession> {
  requireActive(actor);
  const existing = await mentorRepo.findSessionById(sessionId);
  if (!existing) throw notFound("Sesi tidak ditemukan");
  if (existing.mentor_user_id !== actor.id) throw forbidden("Hanya mentor terkait yang dapat menolak sesi ini");

  const updated = await mentorRepo.updateSession(sessionId, ["PENDING"], {
    status: "DECLINED",
    cancel_reason: input.reason?.trim() || null,
    canceled_by: actor.id,
    responded_at: new Date(),
  });
  if (!updated) throw conflict("Hanya sesi berstatus PENDING yang dapat ditolak", "INVALID_STATUS");

  const row = await mentorRepo.findSessionById(sessionId);
  const [dto] = await presentMentorSessions([row!], actor.id);
  return dto!;
}

export async function cancelSession(actor: Actor, sessionId: string, input: { reason?: string | null }): Promise<MentorSession> {
  requireActive(actor);
  const existing = await mentorRepo.findSessionById(sessionId);
  if (!existing) throw notFound("Sesi tidak ditemukan");
  if (existing.student_id !== actor.id && existing.mentor_user_id !== actor.id) {
    throw forbidden("Kamu tidak berhak membatalkan sesi ini");
  }

  const updated = await mentorRepo.updateSession(sessionId, ["PENDING", "CONFIRMED"], {
    status: "CANCELED",
    cancel_reason: input.reason?.trim() || null,
    canceled_by: actor.id,
    canceled_at: new Date(),
  });
  if (!updated) throw conflict("Sesi ini tidak dapat dibatalkan lagi", "INVALID_STATUS");

  const row = await mentorRepo.findSessionById(sessionId);
  const [dto] = await presentMentorSessions([row!], actor.id);
  return dto!;
}

export async function completeSession(actor: Actor, sessionId: string): Promise<MentorSession> {
  requireActive(actor);
  const existing = await mentorRepo.findSessionById(sessionId);
  if (!existing) throw notFound("Sesi tidak ditemukan");
  if (existing.mentor_user_id !== actor.id) throw forbidden("Hanya mentor terkait yang dapat menandai sesi selesai");

  await withTransaction(async (tx) => {
    const updated = await mentorRepo.updateSession(sessionId, ["CONFIRMED"], { status: "COMPLETED", completed_at: new Date() }, tx);
    if (!updated) throw conflict("Hanya sesi berstatus CONFIRMED yang dapat diselesaikan", "INVALID_STATUS");
    await mentorRepo.incrementCompletedCount(existing.mentor_id, tx);
  });

  const row = await mentorRepo.findSessionById(sessionId);
  const [dto] = await presentMentorSessions([row!], actor.id);
  return dto!;
}

export async function updateMyAvailability(actor: Actor, slots: MentorAvailabilitySlot[]): Promise<MentorAvailabilitySlot[]> {
  requireActive(actor);
  const mentor = await mentorRepo.findByUserId(actor.id);
  if (!mentor) throw forbidden("Akun ini belum terdaftar sebagai mentor");

  // Validate no overlapping windows on the same weekday
  const byDay = new Map<number, MentorAvailabilitySlot[]>();
  for (const s of slots) {
    if (s.endMinute <= s.startMinute) throw badRequest("Jam selesai harus lebih besar dari jam mulai", "INVALID_AVAILABILITY");
    const list = byDay.get(s.weekday) ?? [];
    for (const prev of list) {
      if (s.startMinute < prev.endMinute && prev.startMinute < s.endMinute) {
        throw badRequest("Terdapat jadwal yang bertumpuk pada hari yang sama", "OVERLAPPING_AVAILABILITY");
      }
    }
    list.push(s);
    byDay.set(s.weekday, list);
  }

  const saved = await withTransaction((tx) =>
    mentorRepo.replaceAvailability(
      mentor.id,
      slots.map((s) => ({
        id: newId(),
        weekday: s.weekday,
        start_minute: s.startMinute,
        end_minute: s.endMinute,
      })),
      tx,
    ),
  );
  return saved.map((a) => ({ weekday: a.weekday, startMinute: a.start_minute, endMinute: a.end_minute }));
}
