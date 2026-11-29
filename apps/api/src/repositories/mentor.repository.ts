import type { EducationLevel, InterestTag, MentorDeliveryMode, MentorSessionStatus } from "@open-lms/types";
import { sql, type Insertable, type Updateable } from "kysely";
import { db, type Executor } from "../db/kysely";
import type { MentorProfiles, MentorSessions } from "../db/types";

export interface MentorWithUserRow {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  avatar_upload_id: string | null;
  headline: string;
  bio: string | null;
  institution: string | null;
  major: string | null;
  is_undip_partner: boolean;
  delivery_mode: MentorDeliveryMode;
  specialties: string[];
  interests: string[];
  education_levels: EducationLevel[];
  session_minutes: number;
  price_per_session: number;
  is_verified: boolean;
  is_active: boolean;
  sessions_completed: number;
  created_at: Date;
}

export interface MentorSessionJoinedRow {
  id: string;
  mentor_id: string;
  mentor_user_id: string;
  mentor_username: string;
  mentor_display_name: string;
  mentor_avatar_upload_id: string | null;
  mentor_institution: string | null;
  student_id: string;
  student_display_name: string;
  student_avatar_upload_id: string | null;
  student_education_level: EducationLevel | null;
  scheduled_at: Date;
  duration_minutes: number;
  delivery_mode: MentorDeliveryMode;
  topic: string;
  message: string | null;
  status: MentorSessionStatus;
  compatibility_score: number | null;
  meeting_url: string | null;
  location_note: string | null;
  cancel_reason: string | null;
  created_at: Date;
}

const MENTOR_COLUMNS = [
  "mp.id",
  "mp.user_id",
  "u.username",
  "u.display_name",
  "u.avatar_upload_id",
  "mp.headline",
  "mp.bio",
  "mp.institution",
  "mp.major",
  "mp.is_undip_partner",
  "mp.delivery_mode",
  "mp.specialties",
  "mp.interests",
  "mp.education_levels",
  "mp.session_minutes",
  "mp.price_per_session",
  "mp.is_verified",
  "mp.is_active",
  "mp.sessions_completed",
  "mp.created_at",
] as const;

export class MentorRepository {
  async listMentors(opts: { includeInactive?: boolean; q?: string; educationLevel?: EducationLevel; interest?: InterestTag; undipOnly?: boolean }, exec: Executor = db): Promise<MentorWithUserRow[]> {
    let query = exec
      .selectFrom("mentor_profiles as mp")
      .innerJoin("users as u", "u.id", "mp.user_id")
      .select([...MENTOR_COLUMNS])
      .where("u.status", "=", "ACTIVE");

    if (!opts.includeInactive) query = query.where("mp.is_active", "=", true);
    if (opts.educationLevel) query = query.where(sql<boolean>`${opts.educationLevel}::education_level = ANY(mp.education_levels)`);
    if (opts.interest) query = query.where(sql<boolean>`${opts.interest} = ANY(mp.interests)`);
    if (opts.undipOnly) query = query.where("mp.is_undip_partner", "=", true);
    if (opts.q?.trim()) {
      const pattern = `%${opts.q.trim()}%`;
      query = query.where(
        sql<boolean>`(u.display_name ILIKE ${pattern} OR mp.headline ILIKE ${pattern} OR coalesce(mp.institution, '') ILIKE ${pattern} OR array_to_string(mp.specialties, ' ') ILIKE ${pattern})`,
      );
    }

    return (await query.orderBy("mp.is_undip_partner", "desc").orderBy("mp.is_verified", "desc").orderBy("mp.sessions_completed", "desc").execute()) as MentorWithUserRow[];
  }

  findByUsername(username: string, exec: Executor = db): Promise<MentorWithUserRow | undefined> {
    return exec
      .selectFrom("mentor_profiles as mp")
      .innerJoin("users as u", "u.id", "mp.user_id")
      .select([...MENTOR_COLUMNS])
      .where("u.username", "=", username)
      .where("mp.is_active", "=", true)
      .where("u.status", "=", "ACTIVE")
      .executeTakeFirst() as Promise<MentorWithUserRow | undefined>;
  }

  findById(id: string, exec: Executor = db): Promise<MentorWithUserRow | undefined> {
    return exec
      .selectFrom("mentor_profiles as mp")
      .innerJoin("users as u", "u.id", "mp.user_id")
      .select([...MENTOR_COLUMNS])
      .where("mp.id", "=", id)
      .executeTakeFirst() as Promise<MentorWithUserRow | undefined>;
  }

  findByUserId(userId: string, exec: Executor = db): Promise<MentorWithUserRow | undefined> {
    return exec
      .selectFrom("mentor_profiles as mp")
      .innerJoin("users as u", "u.id", "mp.user_id")
      .select([...MENTOR_COLUMNS])
      .where("mp.user_id", "=", userId)
      .executeTakeFirst() as Promise<MentorWithUserRow | undefined>;
  }

  availabilityOf(mentorIds: readonly string[], exec: Executor = db) {
    if (!mentorIds.length) return Promise.resolve([]);
    return exec
      .selectFrom("mentor_availability")
      .select(["id", "mentor_id", "weekday", "start_minute", "end_minute"])
      .where("mentor_id", "in", [...new Set(mentorIds)])
      .orderBy("weekday")
      .orderBy("start_minute")
      .execute();
  }

  bookedTimestamps(mentorId: string, since: Date, exec: Executor = db) {
    return exec
      .selectFrom("mentor_sessions")
      .select(["scheduled_at"])
      .where("mentor_id", "=", mentorId)
      .where("status", "in", ["PENDING", "CONFIRMED"])
      .where("scheduled_at", ">=", since)
      .execute();
  }

  async replaceAvailability(mentorId: string, slots: { id: string; weekday: number; start_minute: number; end_minute: number }[], exec: Executor = db) {
    await exec.deleteFrom("mentor_availability").where("mentor_id", "=", mentorId).execute();
    if (slots.length) {
      await exec
        .insertInto("mentor_availability")
        .values(slots.map((s) => ({ ...s, mentor_id: mentorId })))
        .execute();
    }
    return this.availabilityOf([mentorId], exec);
  }

  insertMentor(row: Insertable<MentorProfiles>, exec: Executor = db) {
    return exec.insertInto("mentor_profiles").values(row).returningAll().executeTakeFirstOrThrow();
  }

  updateMentor(id: string, patch: Updateable<MentorProfiles>, exec: Executor = db) {
    return exec.updateTable("mentor_profiles").set({ ...patch, updated_at: new Date() }).where("id", "=", id).returningAll().executeTakeFirst();
  }

  async countPendingByStudent(studentId: string, exec: Executor = db): Promise<number> {
    const r = await exec
      .selectFrom("mentor_sessions")
      .select((eb) => eb.fn.countAll<number>().as("n"))
      .where("student_id", "=", studentId)
      .where("status", "=", "PENDING")
      .executeTakeFirstOrThrow();
    return Number(r.n);
  }

  async countMonthlyUsed(studentId: string, start: Date, end: Date, exec: Executor = db): Promise<number> {
    const r = await exec
      .selectFrom("mentor_sessions")
      .select((eb) => eb.fn.countAll<number>().as("n"))
      .where("student_id", "=", studentId)
      .where("status", "in", ["PENDING", "CONFIRMED", "COMPLETED"])
      .where("scheduled_at", ">=", start)
      .where("scheduled_at", "<", end)
      .executeTakeFirstOrThrow();
    return Number(r.n);
  }

  async countCompletedForStudent(studentId: string, exec: Executor = db): Promise<number> {
    const r = await exec
      .selectFrom("mentor_sessions")
      .select((eb) => eb.fn.countAll<number>().as("n"))
      .where("student_id", "=", studentId)
      .where("status", "in", ["CONFIRMED", "COMPLETED"])
      .executeTakeFirstOrThrow();
    return Number(r.n);
  }

  async activePlanMentorQuota(userId: string, exec: Executor = db): Promise<{ hasActivePlan: boolean; monthlyLimit: number }> {
    const sub = await exec
      .selectFrom("subscriptions as s")
      .innerJoin("plans as p", "p.id", "s.plan_id")
      .select(["s.status", "p.monthly_mentor_sessions"])
      .where("s.user_id", "=", userId)
      .where("s.status", "in", ["TRIALING", "ACTIVE", "PAST_DUE"])
      .orderBy("s.created_at", "desc")
      .limit(1)
      .executeTakeFirst();
    return {
      hasActivePlan: !!sub,
      monthlyLimit: sub?.monthly_mentor_sessions ?? 6,
    };
  }

  insertSession(row: Insertable<MentorSessions>, exec: Executor = db) {
    return exec.insertInto("mentor_sessions").values(row).returningAll().executeTakeFirstOrThrow();
  }

  findSessionById(id: string, exec: Executor = db): Promise<MentorSessionJoinedRow | undefined> {
    return exec
      .selectFrom("mentor_sessions as ms")
      .innerJoin("mentor_profiles as mp", "mp.id", "ms.mentor_id")
      .innerJoin("users as mu", "mu.id", "mp.user_id")
      .innerJoin("users as su", "su.id", "ms.student_id")
      .select([
        "ms.id",
        "ms.mentor_id",
        "mp.user_id as mentor_user_id",
        "mu.username as mentor_username",
        "mu.display_name as mentor_display_name",
        "mu.avatar_upload_id as mentor_avatar_upload_id",
        "mp.institution as mentor_institution",
        "ms.student_id",
        "su.display_name as student_display_name",
        "su.avatar_upload_id as student_avatar_upload_id",
        "su.education_level as student_education_level",
        "ms.scheduled_at",
        "ms.duration_minutes",
        "ms.delivery_mode",
        "ms.topic",
        "ms.message",
        "ms.status",
        "ms.compatibility_score",
        "ms.meeting_url",
        "ms.location_note",
        "ms.cancel_reason",
        "ms.created_at",
      ])
      .where("ms.id", "=", id)
      .executeTakeFirst() as Promise<MentorSessionJoinedRow | undefined>;
  }

  listSessions(opts: { userId: string; as: "student" | "mentor"; status?: MentorSessionStatus }, exec: Executor = db): Promise<MentorSessionJoinedRow[]> {
    let q = exec
      .selectFrom("mentor_sessions as ms")
      .innerJoin("mentor_profiles as mp", "mp.id", "ms.mentor_id")
      .innerJoin("users as mu", "mu.id", "mp.user_id")
      .innerJoin("users as su", "su.id", "ms.student_id")
      .select([
        "ms.id",
        "ms.mentor_id",
        "mp.user_id as mentor_user_id",
        "mu.username as mentor_username",
        "mu.display_name as mentor_display_name",
        "mu.avatar_upload_id as mentor_avatar_upload_id",
        "mp.institution as mentor_institution",
        "ms.student_id",
        "su.display_name as student_display_name",
        "su.avatar_upload_id as student_avatar_upload_id",
        "su.education_level as student_education_level",
        "ms.scheduled_at",
        "ms.duration_minutes",
        "ms.delivery_mode",
        "ms.topic",
        "ms.message",
        "ms.status",
        "ms.compatibility_score",
        "ms.meeting_url",
        "ms.location_note",
        "ms.cancel_reason",
        "ms.created_at",
      ]);
    q = opts.as === "mentor" ? q.where("mp.user_id", "=", opts.userId) : q.where("ms.student_id", "=", opts.userId);
    if (opts.status) q = q.where("ms.status", "=", opts.status);
    return q.orderBy("ms.scheduled_at", "desc").orderBy("ms.created_at", "desc").execute() as Promise<MentorSessionJoinedRow[]>;
  }

  updateSession(id: string, fromStatus: MentorSessionStatus[], patch: Updateable<MentorSessions>, exec: Executor = db) {
    return exec
      .updateTable("mentor_sessions")
      .set({ ...patch, updated_at: new Date() })
      .where("id", "=", id)
      .where("status", "in", fromStatus)
      .returningAll()
      .executeTakeFirst();
  }

  incrementCompletedCount(mentorId: string, exec: Executor = db) {
    return exec
      .updateTable("mentor_profiles")
      .set((eb) => ({ sessions_completed: eb("sessions_completed", "+", 1), updated_at: new Date() }))
      .where("id", "=", mentorId)
      .execute();
  }
}

export const mentorRepo = new MentorRepository();
