import type {
  EducationLevel,
  InterestTag,
  MentorAvailabilitySlot,
  MentorCard,
  MentorDeliveryMode,
  MentorDetail,
  MentorSession,
  MentorSessionStatus,
  MentorSlot,
  MentoringQuota,
  OpportunityCard,
  OpportunityDetail,
  OpportunityKind,
  OpportunityStatus,
  Page,
} from "@open-lms/types";
import { enc, type Helpers, type PageQuery } from "./helpers";

export interface MentorListQuery {
  q?: string;
  educationLevel?: EducationLevel;
  interest?: InterestTag;
  undipOnly?: boolean;
  sort?: "match" | "sessions" | "newest";
}

export interface OpportunityListQuery extends PageQuery {
  kind?: OpportunityKind;
  level?: EducationLevel;
  q?: string;
  saved?: boolean;
}

export interface AdminMentorUpsertBody {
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

export interface AdminOpportunityBody {
  slug?: string;
  kind: OpportunityKind;
  title: string;
  organizer: string;
  summary: string;
  description: string;
  requirements?: string[];
  benefits?: string[];
  educationLevels: EducationLevel[];
  tags?: string[];
  location?: string | null;
  registrationUrl: string;
  sourceUrl?: string | null;
  opensAt?: string | null;
  deadlineAt: string;
  isVerified?: boolean;
  status?: OpportunityStatus;
}

export function educonnectEndpoints(h: Helpers) {
  const { pub, get, post, put, patch, del, pq } = h;

  const mentors = {
    list: (q?: MentorListQuery) => pub<MentorCard[]>("/mentors", pq(q as Record<string, string | number | boolean | undefined>)),
    detail: (username: string) => pub<MentorDetail>(`/mentors/${enc(username)}`),
    slots: (username: string) => pub<MentorSlot[]>(`/mentors/${enc(username)}/slots`),
  };

  const mentoring = {
    myProfile: () => get<MentorDetail | null>("/mentoring/profile"),
    quota: () => get<MentoringQuota>("/mentoring/quota"),
    sessions: (q?: { as?: "student" | "mentor"; status?: MentorSessionStatus }) =>
      get<MentorSession[]>("/mentoring/sessions", pq(q as Record<string, string | undefined>)),
    request: (body: { mentorId: string; scheduledAt: string; topic: string; message?: string | null }) =>
      post<MentorSession>("/mentoring/sessions", body),
    confirm: (id: string, body: { meetingUrl: string }) => post<MentorSession>(`/mentoring/sessions/${enc(id)}/confirm`, body),
    decline: (id: string, body?: { reason?: string | null }) => post<MentorSession>(`/mentoring/sessions/${enc(id)}/decline`, body ?? {}),
    cancel: (id: string, body?: { reason?: string | null }) => post<MentorSession>(`/mentoring/sessions/${enc(id)}/cancel`, body ?? {}),
    complete: (id: string) => post<MentorSession>(`/mentoring/sessions/${enc(id)}/complete`, {}),
    updateAvailability: (slots: MentorAvailabilitySlot[]) => put<MentorAvailabilitySlot[]>("/mentoring/availability", { slots }),
  };

  const opportunities = {
    list: (q?: OpportunityListQuery) => pub<Page<OpportunityCard>>("/opportunities", pq(q)),
    detail: (slug: string) => pub<OpportunityDetail>(`/opportunities/${enc(slug)}`),
    save: (slug: string) => put(`/opportunities/${enc(slug)}/save`),
    unsave: (slug: string) => del(`/opportunities/${enc(slug)}/save`),
  };

  const adminEduconnect = {
    mentors: {
      list: () => get<MentorDetail[]>("/admin/mentoring/mentors"),
      upsert: (body: AdminMentorUpsertBody) => post<MentorDetail>("/admin/mentoring/mentors", body),
      verify: (id: string, verified: boolean) => patch<MentorDetail>(`/admin/mentoring/mentors/${enc(id)}/verify`, { verified }),
      setActive: (id: string, active: boolean) => patch<MentorDetail>(`/admin/mentoring/mentors/${enc(id)}/active`, { active }),
    },
    opportunities: {
      list: () => get<OpportunityDetail[]>("/admin/opportunities"),
      create: (body: AdminOpportunityBody) => post<OpportunityDetail>("/admin/opportunities", body),
      update: (id: string, body: Partial<AdminOpportunityBody>) => patch<OpportunityDetail>(`/admin/opportunities/${enc(id)}`, body),
      verify: (id: string, verified: boolean) => patch<OpportunityDetail>(`/admin/opportunities/${enc(id)}/verify`, { verified }),
      publish: (id: string, status: OpportunityStatus) => patch<OpportunityDetail>(`/admin/opportunities/${enc(id)}/publish`, { status }),
    },
  };

  return { mentors, mentoring, opportunities, adminEduconnect };
}
