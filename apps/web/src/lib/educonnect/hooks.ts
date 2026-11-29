"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminMentorUpsertBody, AdminOpportunityBody } from "@open-lms/api-client";
import type {
  EducationLevel,
  InterestTag,
  MentorAvailabilitySlot,
  MentorSessionStatus,
  MentoringQuota,
  OpportunityKind,
  StudentLearningProfile,
} from "@open-lms/types";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { qk } from "@/lib/query-keys";
import {
  adminUpdateKitboxDonationStatus,
  adminUpdateKitboxRequestStatus,
  adminUpsertKitboxPackage,
  cancelKitboxDonation,
  cancelKitboxRequest,
  getKitboxImpact,
  listKitboxPackages,
  listMyKitboxDonations,
  listMyKitboxRequests,
  resetDemoData,
  submitKitboxDonation,
  submitKitboxRequest,
} from "./mock-store";

export interface MentorListFilter {
  level?: EducationLevel | "";
  specialty?: string;
  interest?: InterestTag;
  undipOnly?: boolean;
  q?: string;
  sort?: "match" | "popular";
}

export interface OpportunityFilter {
  kind?: OpportunityKind | "ALL";
  level?: EducationLevel | "";
  q?: string;
  savedOnly?: boolean;
}

const EMPTY_PROFILE: StudentLearningProfile = {
  educationLevel: null,
  gradeYear: null,
  interests: [],
  learningGoals: null,
};

// ─── Feature 1.1: Student Learning Profile ──────────────────────────────────

export function useStudentProfile() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: [...qk.educonnectProfile, user?.id ?? "guest", user?.educationLevel ?? null, user?.gradeYear ?? null, (user?.interests ?? []).join(","), user?.learningGoals ?? null],
    queryFn: async (): Promise<StudentLearningProfile> => {
      if (status !== "signed-in" || !user) return EMPTY_PROFILE;
      return {
        educationLevel: user.educationLevel ?? null,
        gradeYear: user.gradeYear ?? null,
        interests: user.interests ?? [],
        learningGoals: user.learningGoals ?? null,
      };
    },
    enabled: status !== "loading",
  });
}

export function useUpdateStudentProfile() {
  const qc = useQueryClient();
  const { setUser } = useAuth();
  return useMutation({
    mutationFn: async (patch: Partial<StudentLearningProfile>) => {
      const updated = await api().users.updateMe({
        educationLevel: patch.educationLevel,
        gradeYear: patch.gradeYear,
        interests: patch.interests,
        learningGoals: patch.learningGoals,
      });
      setUser(updated);
      return {
        educationLevel: updated.educationLevel ?? null,
        gradeYear: updated.gradeYear ?? null,
        interests: updated.interests ?? [],
        learningGoals: updated.learningGoals ?? null,
      } satisfies StudentLearningProfile;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.me });
      void qc.invalidateQueries({ queryKey: qk.educonnectProfile });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
    },
  });
}

// ─── Feature 1.3: 1-on-1 Mentoring ──────────────────────────────────────────

export function useMentors(filter: MentorListFilter = {}) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: [...qk.mentors(filter as Record<string, unknown>), user?.id ?? "guest", user?.educationLevel ?? null, (user?.interests ?? []).join(",")],
    queryFn: async () => {
      const items = await api().mentors.list({
        q: filter.q?.trim() || undefined,
        educationLevel: filter.level || undefined,
        interest: filter.interest,
        undipOnly: filter.undipOnly || undefined,
        sort: filter.sort === "popular" ? "sessions" : "match",
      });
      const spec = (filter.specialty ?? "").trim().toLowerCase();
      if (!spec) return items;
      return items.filter(
        (m) =>
          m.specialties.some((s) => s.toLowerCase().includes(spec)) ||
          m.headline.toLowerCase().includes(spec),
      );
    },
    enabled: status !== "loading",
  });
}

export function useMentorDetail(username: string) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: [...qk.mentor(username), user?.id ?? "guest"],
    queryFn: () => api().mentors.detail(username),
    enabled: !!username && status !== "loading",
  });
}

export function useMentorSlots(username: string) {
  return useQuery({
    queryKey: qk.mentorSlots(username),
    queryFn: () => api().mentors.slots(username),
    enabled: !!username,
  });
}

export function useMentoringQuota() {
  const { status } = useAuth();
  return useQuery({
    queryKey: qk.mentoringQuota,
    queryFn: async (): Promise<MentoringQuota | null> => {
      if (status !== "signed-in") return null;
      return api().mentoring.quota();
    },
    enabled: status !== "loading",
  });
}

export function useMySessions(asRole: "student" | "mentor", statusFilter: MentorSessionStatus | "ALL" = "ALL") {
  const { status } = useAuth();
  return useQuery({
    queryKey: qk.mySessions(asRole, statusFilter),
    queryFn: async () => {
      if (status !== "signed-in") return [];
      return api().mentoring.sessions({
        as: asRole,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      });
    },
    enabled: status !== "loading",
  });
}

export function useActiveMentor() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: ["educonnect-active-mentor", user?.id ?? "guest"],
    queryFn: async () => {
      if (status !== "signed-in" || !user?.isMentor) return null;
      return api().mentoring.myProfile();
    },
    enabled: status !== "loading",
  });
}

export function useRequestSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { mentorId: string; scheduledAt: string; topic: string; message?: string | null }) =>
      api().mentoring.request(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.mySessionsAll });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
      void qc.invalidateQueries({ queryKey: qk.mentoringQuota });
      void qc.invalidateQueries({ queryKey: qk.mySummary });
      void qc.invalidateQueries({ queryKey: qk.educonnectCounts });
    },
  });
}

export function useConfirmSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { sessionId: string; meetingUrl: string }) =>
      api().mentoring.confirm(input.sessionId, { meetingUrl: input.meetingUrl }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.mySessionsAll });
      void qc.invalidateQueries({ queryKey: qk.mySummary });
      void qc.invalidateQueries({ queryKey: qk.educonnectCounts });
    },
  });
}

export function useDeclineSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { sessionId: string; reason?: string }) =>
      api().mentoring.decline(input.sessionId, { reason: input.reason ?? null }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.mySessionsAll });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
      void qc.invalidateQueries({ queryKey: qk.mentoringQuota });
    },
  });
}

export function useCancelSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { sessionId: string; reason?: string }) =>
      api().mentoring.cancel(input.sessionId, { reason: input.reason ?? null }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.mySessionsAll });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
      void qc.invalidateQueries({ queryKey: qk.mentoringQuota });
      void qc.invalidateQueries({ queryKey: qk.mySummary });
      void qc.invalidateQueries({ queryKey: qk.educonnectCounts });
    },
  });
}

export function useCompleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => api().mentoring.complete(sessionId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.mySessionsAll });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
      void qc.invalidateQueries({ queryKey: qk.mySummary });
      void qc.invalidateQueries({ queryKey: qk.educonnectCounts });
    },
  });
}

export function useUpdateMentorAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { mentorId?: string; slots: MentorAvailabilitySlot[] }) =>
      api().mentoring.updateAvailability(input.slots),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["educonnect-active-mentor"] });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
    },
  });
}

// ─── Features 1.4 & 1.5: Opportunities & Bookmarks ──────────────────────────

export function useOpportunities(filter: OpportunityFilter = {}) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: [...qk.opportunities(filter as Record<string, unknown>), user?.id ?? "guest"],
    queryFn: async () => {
      if (filter.savedOnly && status !== "signed-in") return [];
      const page = await api().opportunities.list({
        kind: filter.kind && filter.kind !== "ALL" ? filter.kind : undefined,
        level: filter.level || undefined,
        q: filter.q?.trim() || undefined,
        saved: filter.savedOnly || undefined,
        limit: 50,
      });
      return page.items;
    },
    enabled: status !== "loading",
  });
}

export function useOpportunityDetail(slug: string) {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: [...qk.opportunity(slug), user?.id ?? "guest"],
    queryFn: () => api().opportunities.detail(slug),
    enabled: !!slug && status !== "loading",
  });
}

export function useSavedOpportunities() {
  const { status } = useAuth();
  return useQuery({
    queryKey: qk.mySavedOpportunities,
    queryFn: async () => {
      if (status !== "signed-in") return [];
      const page = await api().my.savedOpportunities({ limit: 50 });
      return page.items;
    },
    enabled: status !== "loading",
  });
}

export function useToggleSaveOpportunity() {
  const qc = useQueryClient();
  const { status } = useAuth();
  return useMutation({
    mutationFn: async (arg: string | { slug: string; saved: boolean }) => {
      if (status !== "signed-in") {
        throw new Error("Masuk ke akunmu terlebih dahulu untuk menyimpan peluang.");
      }
      const slug = typeof arg === "string" ? arg : arg.slug;
      let currentlySaved = typeof arg === "string" ? false : arg.saved;
      if (typeof arg === "string") {
        const detail = await api().opportunities.detail(slug);
        currentlySaved = detail.saved;
      }
      if (currentlySaved) {
        await api().opportunities.unsave(slug);
        return { saved: false };
      }
      await api().opportunities.save(slug);
      return { saved: true };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.opportunitiesAll });
      void qc.invalidateQueries({ queryKey: qk.mySavedOpportunities });
      void qc.invalidateQueries({ queryKey: qk.mySummary });
      void qc.invalidateQueries({ queryKey: qk.educonnectCounts });
    },
  });
}

// ─── Feature 1.6: Stats & Counts ────────────────────────────────────────────

export function useEduconnectCounts() {
  const { status } = useAuth();
  return useQuery({
    queryKey: [...qk.educonnectCounts, status],
    queryFn: async () => {
      if (status !== "signed-in") {
        return { mentorSessions: 0, savedOpportunities: 0, pendingSessions: 0, mentoringQuota: null as MentoringQuota | null };
      }
      const summary = await api().my.summary();
      return {
        mentorSessions: summary.mentorSessions ?? 0,
        savedOpportunities: summary.savedOpportunities ?? 0,
        pendingSessions: 0,
        mentoringQuota: summary.mentoringQuota ?? null,
      };
    },
    enabled: status !== "loading",
  });
}

// ─── Features 1.7 & 1.8: KitBox (Frontend-Only Mock Store per Contract) ─────

export function useKitboxPackages(includeArchived = false) {
  return useQuery({
    queryKey: [...qk.kitboxPackages, includeArchived],
    queryFn: () => listKitboxPackages(includeArchived),
  });
}

export function useKitboxImpact() {
  return useQuery({
    queryKey: qk.kitboxImpact,
    queryFn: () => getKitboxImpact(),
  });
}

export function useMyKitbox() {
  return useQuery({
    queryKey: qk.myKitbox,
    queryFn: () => ({
      requests: listMyKitboxRequests(),
      donations: listMyKitboxDonations(),
    }),
  });
}

export function useSubmitKitboxRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Parameters<typeof submitKitboxRequest>[0]) => submitKitboxRequest(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.myKitbox });
      void qc.invalidateQueries({ queryKey: qk.kitboxPackages });
      void qc.invalidateQueries({ queryKey: qk.kitboxImpact });
    },
  });
}

export function useCancelKitboxRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => cancelKitboxRequest(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.myKitbox });
    },
  });
}

export function useSubmitKitboxDonation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Parameters<typeof submitKitboxDonation>[0]) => submitKitboxDonation(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.myKitbox });
      void qc.invalidateQueries({ queryKey: qk.kitboxImpact });
    },
  });
}

export function useCancelKitboxDonation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => cancelKitboxDonation(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.myKitbox });
      void qc.invalidateQueries({ queryKey: qk.kitboxImpact });
    },
  });
}

// ─── Admin Hooks ────────────────────────────────────────────────────────────

export function useAdminMentors() {
  const { status } = useAuth();
  return useQuery({
    queryKey: qk.admin.list("mentoring"),
    queryFn: () => api().adminEduconnect.mentors.list(),
    enabled: status === "signed-in",
  });
}

export function useAdminUpsertMentor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AdminMentorUpsertBody) => api().adminEduconnect.mentors.upsert(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.admin.area("mentoring") });
      void qc.invalidateQueries({ queryKey: qk.mentorsAll });
    },
  });
}

export function useAdminOpportunities() {
  const { status } = useAuth();
  return useQuery({
    queryKey: qk.admin.list("opportunities"),
    queryFn: () => api().adminEduconnect.opportunities.list(),
    enabled: status === "signed-in",
  });
}

export function useAdminUpsertOpportunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AdminOpportunityBody & { id?: string }) => {
      const { id, ...body } = input;
      return id
        ? api().adminEduconnect.opportunities.update(id, body)
        : api().adminEduconnect.opportunities.create(body);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.admin.area("opportunities") });
      void qc.invalidateQueries({ queryKey: qk.opportunitiesAll });
      void qc.invalidateQueries({ queryKey: qk.mySavedOpportunities });
    },
  });
}

export function useAdminUpdateKitboxRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Parameters<typeof adminUpdateKitboxRequestStatus>[0]) =>
      adminUpdateKitboxRequestStatus(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.myKitbox });
      void qc.invalidateQueries({ queryKey: qk.kitboxPackages });
      void qc.invalidateQueries({ queryKey: qk.kitboxImpact });
    },
  });
}

export function useAdminUpdateKitboxDonation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Parameters<typeof adminUpdateKitboxDonationStatus>[0]) =>
      adminUpdateKitboxDonationStatus(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.myKitbox });
      void qc.invalidateQueries({ queryKey: qk.kitboxImpact });
    },
  });
}

export function useAdminUpsertKitboxPackage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Parameters<typeof adminUpsertKitboxPackage>[0]) => adminUpsertKitboxPackage(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.kitboxPackages });
    },
  });
}

export function useResetEduconnectDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => resetDemoData(),
    onSuccess: () => {
      void qc.invalidateQueries();
    },
  });
}
