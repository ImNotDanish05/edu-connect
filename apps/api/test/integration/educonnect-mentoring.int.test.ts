import type { MentorCard, MentorDetail, MentorSession, MentorSlot, MentoringQuota } from "@open-lms/types";
import { beforeAll, describe, expect, test } from "vitest";
import { newId } from "../../src/core/ids";
import { db } from "../../src/db/kysely";
import { anon, as, createPlan, createUser, subscribe, type TestUser } from "./harness";

describe("educonnect: 1-on-1 mentoring & UNDIP priority (1.3)", () => {
  let admin: TestUser;
  let student: TestUser;
  let undipMentorUser: TestUser;
  let partnerMentorUser: TestUser;
  let undipMentorId: string;
  let partnerMentorId: string;

  beforeAll(async () => {
    admin = await createUser({ role: "ADMIN" });
    student = await createUser({ role: "LEARNER" });
    undipMentorUser = await createUser({ role: "INSTRUCTOR", displayName: "Mentor UNDIP Test" });
    partnerMentorUser = await createUser({ role: "INSTRUCTOR", displayName: "Mentor Mitra Test" });

    await as(student)
      .patch("/api/users/me")
      .send({
        educationLevel: "SMA",
        gradeYear: 11,
        interests: ["ekonomi", "persiapan-snbt", "olimpiade"],
        learningGoals: "Lolos SNBT Ekonomi UNDIP",
      })
      .expect(200);

    const undipCreated = (
      await as(admin)
        .post("/api/admin/mentoring/mentors")
        .send({
          userId: undipMentorUser.id,
          headline: "Mentor FEB UNDIP Test",
          institution: "FEB UNDIP",
          isUndipPartner: true,
          deliveryMode: "HYBRID",
          specialties: ["Ekonomi SMA", "Persiapan SNBT"],
          interests: ["ekonomi", "persiapan-snbt", "olimpiade"],
          educationLevels: ["SMA"],
          sessionMinutes: 60,
          isVerified: true,
          isActive: true,
        })
        .expect(200)
    ).body as MentorDetail;
    undipMentorId = undipCreated.id;

    const partnerCreated = (
      await as(admin)
        .post("/api/admin/mentoring/mentors")
        .send({
          userId: partnerMentorUser.id,
          headline: "Mentor Kampus Mitra Test",
          institution: "ITB",
          isUndipPartner: false,
          deliveryMode: "HYBRID", // forced to ONLINE by backend for non-UNDIP partners
          specialties: ["Ekonomi SMA", "Persiapan SNBT"],
          interests: ["ekonomi", "persiapan-snbt", "olimpiade"],
          educationLevels: ["SMA"],
          sessionMinutes: 60,
          isVerified: true,
          isActive: true,
        })
        .expect(200)
    ).body as MentorDetail;
    partnerMentorId = partnerCreated.id;

    // Seed weekly availability for every day (0..6) 15:00-20:00 WIB so slots are guaranteed >12h ahead
    const allWeek = Array.from({ length: 7 }, (_, weekday) => ({ weekday, startMinute: 900, endMinute: 1200 }));
    await as(undipMentorUser).put("/api/mentoring/availability").send({ slots: allWeek }).expect(200);
    await as(partnerMentorUser).put("/api/mentoring/availability").send({ slots: allWeek }).expect(200);

    // Ensure clean state on non-UNDIP delivery mode constraint
    expect(partnerCreated.deliveryMode).toBe("ONLINE");
    expect(undipCreated.deliveryMode).toBe("HYBRID");
  });

  test("prioritizes UNDIP mentor on equal compatibility and supports full session lifecycle + quota", async () => {
    const mentors = (await as(student).get("/api/mentors?sort=match").expect(200)).body as MentorCard[];
    const undipIdx = mentors.findIndex((m) => m.id === undipMentorId);
    const partnerIdx = mentors.findIndex((m) => m.id === partnerMentorId);
    expect(undipIdx).toBeGreaterThanOrEqual(0);
    expect(partnerIdx).toBeGreaterThanOrEqual(0);
    expect(undipIdx).toBeLessThan(partnerIdx);

    const slots = (await anon().get(`/api/mentors/${undipMentorUser.username}/slots`).expect(200)).body as MentorSlot[];
    expect(slots.length).toBeGreaterThan(0);
    const chosenSlot = slots[0]!;

    // Self booking rejected
    await as(undipMentorUser)
      .post("/api/mentoring/sessions")
      .send({ mentorId: undipMentorId, scheduledAt: chosenSlot.startsAt, topic: "Tes diri sendiri" })
      .expect(400);

    // Unsubscribed student is locked from booking (403 SUBSCRIPTION_REQUIRED)
    await as(student)
      .post("/api/mentoring/sessions")
      .send({ mentorId: undipMentorId, scheduledAt: chosenSlot.startsAt, topic: "Belum berlangganan" })
      .expect(403)
      .expect((r) => expect(r.body.code).toBe("SUBSCRIPTION_REQUIRED"));

    // Subscribe student to active plan
    const plan = await createPlan();
    await subscribe(student, plan.id);

    // Student books slot -> PENDING
    const created = (
      await as(student)
        .post("/api/mentoring/sessions")
        .send({ mentorId: undipMentorId, scheduledAt: chosenSlot.startsAt, topic: "Bedah Soal Ekonomi SNBT" })
        .expect(201)
    ).body as MentorSession;
    expect(created.status).toBe("PENDING");
    expect(created.deliveryMode).toBe("ONLINE");

    // Same slot cannot be double-booked
    const student2 = await createUser({ role: "LEARNER" });
    await subscribe(student2, plan.id);
    await as(student2)
      .post("/api/mentoring/sessions")
      .send({ mentorId: undipMentorId, scheduledAt: chosenSlot.startsAt, topic: "Rebutan slot" })
      .expect(409);

    // Quota reflects 1 used out of 6
    const quota = (await as(student).get("/api/mentoring/quota").expect(200)).body as MentoringQuota;
    expect(quota.usedThisMonth).toBeGreaterThanOrEqual(1);
    expect(quota.monthlyLimit).toBe(6);

    // Mentor confirms with Google Meet link -> CONFIRMED
    const confirmed = (
      await as(undipMentorUser)
        .post(`/api/mentoring/sessions/${created.id}/confirm`)
        .send({ meetingUrl: "https://meet.google.com/abc-defg-hij" })
        .expect(200)
    ).body as MentorSession;
    expect(confirmed.status).toBe("CONFIRMED");
    expect(confirmed.meetingUrl).toBe("https://meet.google.com/abc-defg-hij");

    // Mentor marks complete -> COMPLETED & increments sessions_completed
    const completed = (await as(undipMentorUser).post(`/api/mentoring/sessions/${created.id}/complete`).send({}).expect(200)).body as MentorSession;
    expect(completed.status).toBe("COMPLETED");

    const updatedMentor = await db.selectFrom("mentor_profiles").select("sessions_completed").where("id", "=", undipMentorId).executeTakeFirstOrThrow();
    expect(updatedMentor.sessions_completed).toBe(1);

    // Cancel flow on second slot
    const secondSlot = slots[1] ?? { startsAt: new Date(Date.now() + 5 * 86_400_000).toISOString(), endsAt: "" };
    if (slots[1]) {
      const s2 = (
        await as(student)
          .post("/api/mentoring/sessions")
          .send({ mentorId: undipMentorId, scheduledAt: secondSlot.startsAt, topic: "Pembatalan tes" })
          .expect(201)
      ).body as MentorSession;
      const canceled = (await as(student).post(`/api/mentoring/sessions/${s2.id}/cancel`).send({ reason: "Ada jadwal sekolah" }).expect(200)).body as MentorSession;
      expect(canceled.status).toBe("CANCELED");
    }
    expect(newId()).toBeTruthy();
  });
});
