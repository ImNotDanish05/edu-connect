import type { InterestTag, MentorAvailabilitySlot, MentorCard, MentorDetail, MentorSession, StudentLearningProfile } from "@open-lms/types";
import { db, type Executor } from "../db/kysely";
import { computeCompatibility } from "../domain/mentor-match";
import type { MentorSessionJoinedRow, MentorWithUserRow } from "../repositories/mentor.repository";
import { loadMedia, urlOf } from "./media.presenter";

export function toMentorCard(
  row: MentorWithUserRow,
  avatarUrl: string | null,
  studentProfile: StudentLearningProfile | null,
): MentorCard {
  const interests = (row.interests ?? []) as InterestTag[];
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl,
    headline: row.headline,
    institution: row.institution,
    isUndipPartner: row.is_undip_partner,
    deliveryMode: row.delivery_mode,
    specialties: row.specialties ?? [],
    educationLevels: row.education_levels ?? [],
    isVerified: row.is_verified,
    isActive: row.is_active,
    sessionsCompleted: row.sessions_completed,
    pricePerSession: row.price_per_session,
    sessionMinutes: row.session_minutes,
    compatibility: computeCompatibility(studentProfile, {
      educationLevels: row.education_levels ?? [],
      interests,
      specialties: row.specialties ?? [],
      isVerified: row.is_verified,
    }),
  };
}

export function toMentorDetail(
  row: MentorWithUserRow,
  avatarUrl: string | null,
  availability: { weekday: number; start_minute: number; end_minute: number }[],
  studentProfile: StudentLearningProfile | null,
): MentorDetail {
  const slots: MentorAvailabilitySlot[] = availability.map((a) => ({
    weekday: a.weekday,
    startMinute: a.start_minute,
    endMinute: a.end_minute,
  }));
  return {
    ...toMentorCard(row, avatarUrl, studentProfile),
    bio: row.bio,
    major: row.major,
    interests: (row.interests ?? []) as InterestTag[],
    availability: slots,
  };
}

export async function presentMentorSessions(
  rows: readonly MentorSessionJoinedRow[],
  viewerUserId: string,
  exec: Executor = db,
): Promise<MentorSession[]> {
  const media = await loadMedia(
    rows.flatMap((r) => [r.mentor_avatar_upload_id, r.student_avatar_upload_id]),
    exec,
  );
  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    scheduledAt: r.scheduled_at.toISOString(),
    durationMinutes: r.duration_minutes,
    deliveryMode: r.delivery_mode === "OFFLINE" ? "OFFLINE" : "ONLINE",
    topic: r.topic,
    message: r.message,
    meetingUrl: r.meeting_url,
    locationNote: r.location_note,
    compatibilityScore: r.compatibility_score,
    cancelReason: r.cancel_reason,
    mentor: {
      id: r.mentor_id,
      username: r.mentor_username,
      displayName: r.mentor_display_name,
      avatarUrl: urlOf(media, r.mentor_avatar_upload_id, "thumb"),
      institution: r.mentor_institution,
    },
    student: {
      id: r.student_id,
      displayName: r.student_display_name,
      avatarUrl: urlOf(media, r.student_avatar_upload_id, "thumb"),
      educationLevel: r.student_education_level,
    },
    viewerRole: r.mentor_user_id === viewerUserId ? "MENTOR" : "STUDENT",
    createdAt: r.created_at.toISOString(),
  }));
}
