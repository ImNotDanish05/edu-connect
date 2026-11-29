import type { EducationLevel, OpportunityDetail, OpportunityKind, OpportunityStatus } from "@open-lms/types";
import { requireArea, type Actor } from "../core/context";
import { badRequest, conflict, notFound } from "../core/errors";
import { newId } from "../core/ids";
import { safeUrl } from "../domain/safe-url";
import { toOpportunityDetail } from "../presenters/opportunity.presenter";
import { opportunityRepo } from "../repositories/opportunity.repository";
import { audit } from "./audit.service";

function toSlug(input: string): string {
  const s = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return s || `peluang-${Date.now()}`;
}

export interface AdminOpportunityInput {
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

export async function listAdminOpportunities(actor: Actor): Promise<OpportunityDetail[]> {
  requireArea(actor, "opportunities");
  const rows = await opportunityRepo.listAllAdmin();
  return rows.map((r) => toOpportunityDetail(r, false));
}

export async function createOpportunity(actor: Actor, input: AdminOpportunityInput): Promise<OpportunityDetail> {
  requireArea(actor, "opportunities");
  const regUrl = safeUrl(input.registrationUrl);
  if (!regUrl) throw badRequest("Masukkan tautan pendaftaran http/https yang valid", "URL_INVALID");
  const srcUrl = input.sourceUrl ? safeUrl(input.sourceUrl) : null;
  if (input.sourceUrl && !srcUrl) throw badRequest("Masukkan tautan sumber http/https yang valid", "URL_INVALID");

  const slug = input.slug ? toSlug(input.slug) : toSlug(input.title);
  const existing = await opportunityRepo.findBySlug(slug);
  if (existing) throw conflict("Slug peluang sudah digunakan", "SLUG_TAKEN");

  const id = newId();
  await opportunityRepo.insert({
    id,
    slug,
    kind: input.kind,
    title: input.title.trim(),
    organizer: input.organizer.trim(),
    summary: input.summary.trim(),
    description: input.description.trim(),
    requirements: input.requirements ?? [],
    benefits: input.benefits ?? [],
    education_levels: input.educationLevels,
    tags: input.tags ?? [],
    location: input.location?.trim() || null,
    registration_url: regUrl,
    source_url: srcUrl,
    opens_at: input.opensAt ? new Date(input.opensAt) : null,
    deadline_at: new Date(input.deadlineAt),
    is_verified: input.isVerified ?? false,
    verified_at: input.isVerified ? new Date() : null,
    verified_by: input.isVerified ? actor.id : null,
    status: input.status ?? "DRAFT",
    created_by: actor.id,
  });

  await audit({ actorId: actor.id, action: "opportunity.create", entityType: "opportunity", entityId: id });
  const row = await opportunityRepo.findById(id);
  return toOpportunityDetail(row!, false);
}

export async function updateOpportunity(actor: Actor, id: string, input: Partial<AdminOpportunityInput>): Promise<OpportunityDetail> {
  requireArea(actor, "opportunities");
  const existing = await opportunityRepo.findById(id);
  if (!existing) throw notFound("Peluang tidak ditemukan");

  let regUrl: string | undefined;
  if (input.registrationUrl !== undefined) {
    const valid = safeUrl(input.registrationUrl);
    if (!valid) throw badRequest("Masukkan tautan pendaftaran http/https yang valid", "URL_INVALID");
    regUrl = valid;
  }
  let srcUrl: string | null | undefined;
  if (input.sourceUrl !== undefined) {
    srcUrl = input.sourceUrl ? safeUrl(input.sourceUrl) : null;
    if (input.sourceUrl && !srcUrl) throw badRequest("Masukkan tautan sumber http/https yang valid", "URL_INVALID");
  }

  await opportunityRepo.update(id, {
    ...(input.kind !== undefined ? { kind: input.kind } : {}),
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.organizer !== undefined ? { organizer: input.organizer.trim() } : {}),
    ...(input.summary !== undefined ? { summary: input.summary.trim() } : {}),
    ...(input.description !== undefined ? { description: input.description.trim() } : {}),
    ...(input.requirements !== undefined ? { requirements: input.requirements } : {}),
    ...(input.benefits !== undefined ? { benefits: input.benefits } : {}),
    ...(input.educationLevels !== undefined ? { education_levels: input.educationLevels } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    ...(input.location !== undefined ? { location: input.location?.trim() || null } : {}),
    ...(regUrl !== undefined ? { registration_url: regUrl } : {}),
    ...(srcUrl !== undefined ? { source_url: srcUrl } : {}),
    ...(input.opensAt !== undefined ? { opens_at: input.opensAt ? new Date(input.opensAt) : null } : {}),
    ...(input.deadlineAt !== undefined ? { deadline_at: new Date(input.deadlineAt) } : {}),
    ...(input.isVerified !== undefined
      ? {
          is_verified: input.isVerified,
          verified_at: input.isVerified ? new Date() : null,
          verified_by: input.isVerified ? actor.id : null,
        }
      : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
  });

  await audit({ actorId: actor.id, action: "opportunity.update", entityType: "opportunity", entityId: id });
  const row = await opportunityRepo.findById(id);
  return toOpportunityDetail(row!, false);
}

export async function setOpportunityVerified(actor: Actor, id: string, verified: boolean): Promise<OpportunityDetail> {
  requireArea(actor, "opportunities");
  const existing = await opportunityRepo.findById(id);
  if (!existing) throw notFound("Peluang tidak ditemukan");
  await opportunityRepo.update(id, {
    is_verified: verified,
    verified_at: verified ? new Date() : null,
    verified_by: verified ? actor.id : null,
  });
  await audit({ actorId: actor.id, action: verified ? "opportunity.verify" : "opportunity.unverify", entityType: "opportunity", entityId: id });
  const row = await opportunityRepo.findById(id);
  return toOpportunityDetail(row!, false);
}

export async function setOpportunityStatus(actor: Actor, id: string, status: OpportunityStatus): Promise<OpportunityDetail> {
  requireArea(actor, "opportunities");
  const existing = await opportunityRepo.findById(id);
  if (!existing) throw notFound("Peluang tidak ditemukan");
  await opportunityRepo.update(id, { status });
  await audit({ actorId: actor.id, action: `opportunity.${status.toLowerCase()}`, entityType: "opportunity", entityId: id });
  const row = await opportunityRepo.findById(id);
  return toOpportunityDetail(row!, false);
}
