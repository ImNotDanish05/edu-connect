import type {
  EducationLevel,
  InterestTag,
  MentorCard,
  MentorDeliveryMode,
  MentorDetail,
  MentorSlot,
  StudentLearningProfile,
} from "@open-lms/types";
import { requireArea, type Actor } from "../core/context";
import { badRequest, notFound } from "../core/errors";
import { newId } from "../core/ids";
import { db } from "../db/kysely";
import { upcomingSlots } from "../domain/mentor-slots";
import { loadMedia, urlOf } from "../presenters/media.presenter";
import { toMentorCard, toMentorDetail } from "../presenters/mentor.presenter";
import { mentorRepo } from "../repositories/mentor.repository";
import { userRepo } from "../repositories/user.repository";
import { audit } from "./audit.service";

async function viewerLearningProfile(viewer: Actor | null): Promise<StudentLearningProfile | null> {
  if (!viewer) return null;
  const user = await userRepo.findById(viewer.id);
  if (!user) return null;
  return {
    educationLevel: user.education_level,
    gradeYear: user.grade_year,
    interests: (user.interests ?? []) as InterestTag[],
    learningGoals: user.learning_goals,
  };
}

export async function listMentors(
  viewer: Actor | null,
  q: { q?: string; educationLevel?: EducationLevel; interest?: InterestTag; undipOnly?: boolean; sort?: "match" | "sessions" | "newest" },
): Promise<MentorCard[]> {
  const [rows, studentProfile] = await Promise.all([
    mentorRepo.listMentors({ q: q.q, educationLevel: q.educationLevel, interest: q.interest, undipOnly: q.undipOnly }),
    viewerLearningProfile(viewer),
  ]);
  const media = await loadMedia(rows.map((r) => r.avatar_upload_id));
  const cards = rows.map((r) => toMentorCard(r, urlOf(media, r.avatar_upload_id, "thumb"), studentProfile));

  const sort = q.sort ?? "match";
  if (sort === "sessions") {
    cards.sort((a, b) => b.sessionsCompleted - a.sessionsCompleted || Number(b.isUndipPartner) - Number(a.isUndipPartner));
  } else if (sort === "newest") {
    const byId = new Map(rows.map((r) => [r.id, r.created_at.getTime()]));
    cards.sort((a, b) => (byId.get(b.id) ?? 0) - (byId.get(a.id) ?? 0));
  } else {
    cards.sort((a, b) => {
      const scoreDiff = (b.compatibility?.score ?? 0) - (a.compatibility?.score ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      if (b.isUndipPartner !== a.isUndipPartner) return Number(b.isUndipPartner) - Number(a.isUndipPartner);
      if (b.isVerified !== a.isVerified) return Number(b.isVerified) - Number(a.isVerified);
      return b.sessionsCompleted - a.sessionsCompleted;
    });
  }
  return cards;
}

export async function mentorDetail(viewer: Actor | null, username: string): Promise<MentorDetail> {
  const row = await mentorRepo.findByUsername(username);
  if (!row) throw notFound("Mentor tidak ditemukan");
  const [availability, media, studentProfile] = await Promise.all([
    mentorRepo.availabilityOf([row.id]),
    loadMedia([row.avatar_upload_id]),
    viewerLearningProfile(viewer),
  ]);
  return toMentorDetail(row, urlOf(media, row.avatar_upload_id, "thumb"), availability, studentProfile);
}

export async function mentorSlots(username: string): Promise<MentorSlot[]> {
  const row = await mentorRepo.findByUsername(username);
  if (!row) throw notFound("Mentor tidak ditemukan");
  const now = new Date();
  const [availability, booked] = await Promise.all([
    mentorRepo.availabilityOf([row.id]),
    mentorRepo.bookedTimestamps(row.id, now),
  ]);
  return upcomingSlots(
    availability.map((a) => ({ weekday: a.weekday, startMinute: a.start_minute, endMinute: a.end_minute })),
    booked.map((b) => b.scheduled_at.toISOString()),
    now,
    { days: 14, minLeadHours: 12, minutes: row.session_minutes },
  );
}

// ─── Admin Mentoring ────────────────────────────────────────────────────────

export async function adminListMentors(actor: Actor): Promise<MentorDetail[]> {
  requireArea(actor, "mentoring");
  const rows = await mentorRepo.listMentors({ includeInactive: true });
  const [availability, media] = await Promise.all([
    mentorRepo.availabilityOf(rows.map((r) => r.id)),
    loadMedia(rows.map((r) => r.avatar_upload_id)),
  ]);
  const availMap = new Map<string, typeof availability>();
  for (const a of availability) availMap.set(a.mentor_id, [...(availMap.get(a.mentor_id) ?? []), a]);
  return rows.map((r) => toMentorDetail(r, urlOf(media, r.avatar_upload_id, "thumb"), availMap.get(r.id) ?? [], null));
}

export interface AdminMentorUpsertInput {
  id?: string;
  userId?: string;
  email?: string;
  headline: string;
  bio?: string | null;
  institution?: string | null;
  major?: string | null;
  isUndipPartner?: boolean;
  deliveryMode?: MentorDeliveryMode;
  specialties: string[];
  interests: InterestTag[];
  educationLevels: EducationLevel[];
  sessionMinutes?: 30 | 45 | 60 | 90;
  pricePerSession?: number;
  isVerified?: boolean;
  isActive?: boolean;
}

export async function adminUpsertMentor(actor: Actor, input: AdminMentorUpsertInput): Promise<MentorDetail> {
  requireArea(actor, "mentoring");

  const isUndip = input.isUndipPartner ?? false;
  const deliveryMode: MentorDeliveryMode = isUndip ? (input.deliveryMode ?? "HYBRID") : "ONLINE";

  let existing = input.id ? await mentorRepo.findById(input.id) : undefined;
  let targetUserId = input.userId;

  if (!existing && !targetUserId && input.email) {
    const u = await userRepo.findByEmail(input.email.toLowerCase());
    if (!u) throw notFound("Akun pengguna dengan email tersebut tidak ditemukan", "USER_NOT_FOUND");
    targetUserId = u.id;
  }

  if (!existing && targetUserId) {
    existing = await mentorRepo.findByUserId(targetUserId);
  }

  if (existing) {
    await mentorRepo.updateMentor(existing.id, {
      headline: input.headline.trim(),
      bio: input.bio?.trim() || null,
      institution: input.institution?.trim() || null,
      major: input.major?.trim() || null,
      is_undip_partner: isUndip,
      delivery_mode: deliveryMode,
      specialties: input.specialties,
      interests: input.interests,
      education_levels: input.educationLevels,
      session_minutes: input.sessionMinutes ?? existing.session_minutes,
      price_per_session: input.pricePerSession ?? existing.price_per_session,
      ...(input.isVerified !== undefined
        ? {
            is_verified: input.isVerified,
            verified_at: input.isVerified ? new Date() : null,
            verified_by: input.isVerified ? actor.id : null,
          }
        : {}),
      ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
    });
    await audit({ actorId: actor.id, action: "mentor.update", entityType: "mentor_profile", entityId: existing.id });
    const updated = await mentorRepo.findById(existing.id);
    if (!updated) throw notFound("Mentor tidak ditemukan");
    const [avail, media] = await Promise.all([mentorRepo.availabilityOf([updated.id]), loadMedia([updated.avatar_upload_id])]);
    return toMentorDetail(updated, urlOf(media, updated.avatar_upload_id, "thumb"), avail, null);
  }

  if (!targetUserId) {
    throw badRequest("Sertakan userId atau email akun yang akan dijadikan mentor", "USER_REQUIRED");
  }
  const user = await userRepo.findById(targetUserId);
  if (!user) throw notFound("Pengguna tidak ditemukan", "USER_NOT_FOUND");

  const id = newId();
  await mentorRepo.insertMentor({
    id,
    user_id: user.id,
    headline: input.headline.trim(),
    bio: input.bio?.trim() || null,
    institution: input.institution?.trim() || null,
    major: input.major?.trim() || null,
    is_undip_partner: isUndip,
    delivery_mode: deliveryMode,
    specialties: input.specialties,
    interests: input.interests,
    education_levels: input.educationLevels,
    session_minutes: input.sessionMinutes ?? 60,
    price_per_session: input.pricePerSession ?? 0,
    is_verified: input.isVerified ?? false,
    verified_at: input.isVerified ? new Date() : null,
    verified_by: input.isVerified ? actor.id : null,
    is_active: input.isActive ?? true,
  });

  if (user.role === "LEARNER") {
    await db.updateTable("users").set({ role: "INSTRUCTOR" }).where("id", "=", user.id).execute();
  }

  await audit({ actorId: actor.id, action: "mentor.create", entityType: "mentor_profile", entityId: id });
  const created = await mentorRepo.findById(id);
  if (!created) throw notFound("Mentor tidak ditemukan");
  const [avail, media] = await Promise.all([mentorRepo.availabilityOf([created.id]), loadMedia([created.avatar_upload_id])]);
  return toMentorDetail(created, urlOf(media, created.avatar_upload_id, "thumb"), avail, null);
}

export async function adminSetMentorVerified(actor: Actor, id: string, verified: boolean): Promise<MentorDetail> {
  requireArea(actor, "mentoring");
  const existing = await mentorRepo.findById(id);
  if (!existing) throw notFound("Mentor tidak ditemukan");
  await mentorRepo.updateMentor(id, {
    is_verified: verified,
    verified_at: verified ? new Date() : null,
    verified_by: verified ? actor.id : null,
  });
  await audit({ actorId: actor.id, action: verified ? "mentor.verify" : "mentor.unverify", entityType: "mentor_profile", entityId: id });
  const updated = await mentorRepo.findById(id);
  if (!updated) throw notFound("Mentor tidak ditemukan");
  const [avail, media] = await Promise.all([mentorRepo.availabilityOf([id]), loadMedia([updated.avatar_upload_id])]);
  return toMentorDetail(updated, urlOf(media, updated.avatar_upload_id, "thumb"), avail, null);
}

export async function adminSetMentorActive(actor: Actor, id: string, active: boolean): Promise<MentorDetail> {
  requireArea(actor, "mentoring");
  const existing = await mentorRepo.findById(id);
  if (!existing) throw notFound("Mentor tidak ditemukan");
  await mentorRepo.updateMentor(id, { is_active: active });
  await audit({ actorId: actor.id, action: active ? "mentor.activate" : "mentor.deactivate", entityType: "mentor_profile", entityId: id });
  const updated = await mentorRepo.findById(id);
  if (!updated) throw notFound("Mentor tidak ditemukan");
  const [avail, media] = await Promise.all([mentorRepo.availabilityOf([id]), loadMedia([updated.avatar_upload_id])]);
  return toMentorDetail(updated, urlOf(media, updated.avatar_upload_id, "thumb"), avail, null);
}
