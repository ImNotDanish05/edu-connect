import type { OpportunityCard, OpportunityDetail } from "@open-lms/types";
import { renderAuthored } from "../domain/markdown";
import type { OpportunityRow } from "../repositories/opportunity.repository";

export function toOpportunityCard(r: OpportunityRow, saved: boolean): OpportunityCard {
  return {
    id: r.id,
    slug: String(r.slug),
    kind: r.kind,
    title: r.title,
    organizer: r.organizer,
    summary: r.summary,
    educationLevels: r.education_levels ?? [],
    tags: r.tags ?? [],
    location: r.location,
    deadlineAt: r.deadline_at.toISOString(),
    isVerified: r.is_verified,
    saved,
    saveCount: r.save_count,
    status: r.status,
  };
}

export function toOpportunityDetail(r: OpportunityRow, saved: boolean): OpportunityDetail {
  return {
    ...toOpportunityCard(r, saved),
    descriptionHtml: renderAuthored(r.description),
    requirements: r.requirements ?? [],
    benefits: r.benefits ?? [],
    registrationUrl: r.registration_url,
    sourceUrl: r.source_url,
    opensAt: r.opens_at?.toISOString() ?? null,
  };
}
