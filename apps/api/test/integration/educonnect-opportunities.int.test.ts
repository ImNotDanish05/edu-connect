import type { LearningSummary, OpportunityCard, OpportunityDetail, Page } from "@open-lms/types";
import { beforeAll, describe, expect, test } from "vitest";
import { anon, as, createUser, type TestUser } from "./harness";
import { token } from "./learning-helpers";

describe("educonnect: opportunities (1.4), bookmarks (1.5) & dashboard summary (1.6)", () => {
  const tag = token();
  let admin: TestUser;
  let student: TestUser;
  let activeSlug: string;
  let expiredSlug: string;

  beforeAll(async () => {
    admin = await createUser({ role: "ADMIN" });
    student = await createUser({ role: "LEARNER" });

    const activeOpp = (
      await as(admin)
        .post("/api/admin/opportunities")
        .send({
          kind: "SCHOLARSHIP",
          title: `${tag} Beasiswa SMA Aktif`,
          organizer: "Yayasan Demo",
          summary: "Beasiswa pelajar SMA/SMK aktif",
          description: "Detail syarat beasiswa pelajar SMA dan SMK.",
          educationLevels: ["SMA"],
          registrationUrl: "https://beasiswa.example.com",
          deadlineAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
          isVerified: true,
          status: "PUBLISHED",
        })
        .expect(201)
    ).body as OpportunityDetail;
    activeSlug = activeOpp.slug;

    const expiredOpp = (
      await as(admin)
        .post("/api/admin/opportunities")
        .send({
          kind: "COMPETITION",
          title: `${tag} Lomba Kedaluwarsa`,
          organizer: "Panitia Demo",
          summary: "Sudah lewat deadline",
          description: "Seharusnya tersembunyi dari katalog publik.",
          educationLevels: ["SMP"],
          registrationUrl: "https://lomba.example.com",
          deadlineAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
          isVerified: true,
          status: "PUBLISHED",
        })
        .expect(201)
    ).body as OpportunityDetail;
    expiredSlug = expiredOpp.slug;
  });

  test("hides expired opportunities publicly, supports idempotent bookmarks, and feeds /api/my/summary", async () => {
    const pub = (await anon().get(`/api/opportunities?q=${tag}`).expect(200)).body as Page<OpportunityCard>;
    expect(pub.items.map((o) => o.slug)).toEqual([activeSlug]);
    expect(pub.items.some((o) => o.slug === expiredSlug)).toBe(false);

    // Idempotent save
    await as(student).put(`/api/opportunities/${activeSlug}/save`).expect(204);
    await as(student).put(`/api/opportunities/${activeSlug}/save`).expect(204);

    const detail = (await as(student).get(`/api/opportunities/${activeSlug}`).expect(200)).body as OpportunityDetail;
    expect(detail.saved).toBe(true);
    expect(detail.saveCount).toBe(1);

    const savedPage = (await as(student).get("/api/my/saved-opportunities").expect(200)).body as Page<OpportunityCard>;
    expect(savedPage.items.map((o) => o.slug)).toContain(activeSlug);

    const summary = (await as(student).get("/api/my/summary").expect(200)).body as LearningSummary;
    expect(summary.savedOpportunities).toBe(1);
    expect(summary.mentorSessions).toBe(0);
    expect(summary.mentoringQuota?.monthlyLimit).toBe(6);

    // Idempotent unsave
    await as(student).delete(`/api/opportunities/${activeSlug}/save`).expect(204);
    await as(student).delete(`/api/opportunities/${activeSlug}/save`).expect(204);

    const afterUnsave = (await as(student).get(`/api/opportunities/${activeSlug}`).expect(200)).body as OpportunityDetail;
    expect(afterUnsave.saved).toBe(false);
    expect(afterUnsave.saveCount).toBe(0);
  });
});
