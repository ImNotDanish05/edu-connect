import type { EducationLevel, OpportunityCard, OpportunityDetail, OpportunityKind, Page } from "@open-lms/types";
import type { Actor } from "../core/context";
import { requireActive } from "../core/context";
import { withTransaction } from "../core/effects";
import { notFound } from "../core/errors";
import { toOpportunityCard, toOpportunityDetail } from "../presenters/opportunity.presenter";
import { decodeTime, encodeTime } from "../repositories/keyset";
import { opportunityRepo } from "../repositories/opportunity.repository";

export async function listOpportunities(
  viewer: Actor | null,
  q: { kind?: OpportunityKind; level?: EducationLevel; q?: string; saved?: boolean; cursor?: string; limit?: number },
): Promise<Page<OpportunityCard>> {
  const limit = q.limit ?? 20;
  if (q.saved && !viewer) return { items: [], nextCursor: null };
  const rows = await opportunityRepo.listPublic({
    kind: q.kind,
    level: q.level,
    q: q.q,
    savedOnly: q.saved,
    viewerId: viewer?.id,
    cursor: decodeTime(q.cursor),
    limit,
  });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const savedIds = viewer ? await opportunityRepo.savedSet(viewer.id, page.map((r) => r.id)) : new Set<string>();
  const last = page[page.length - 1];
  return {
    items: page.map((r) => toOpportunityCard(r, savedIds.has(r.id))),
    nextCursor: hasMore && last?._at ? encodeTime(last._at, last.id) : null,
  };
}

export async function opportunityDetail(viewer: Actor | null, slug: string): Promise<OpportunityDetail> {
  const row = await opportunityRepo.findBySlug(slug);
  if (!row) throw notFound("Peluang tidak ditemukan");
  const isOperator = viewer && (viewer.role === "ADMIN" || viewer.role === "SUPPORT");
  if (row.status !== "PUBLISHED" && !isOperator) throw notFound("Peluang tidak ditemukan");
  const saved = viewer ? (await opportunityRepo.savedSet(viewer.id, [row.id])).has(row.id) : false;
  return toOpportunityDetail(row, saved);
}

export async function saveOpportunity(actor: Actor, slug: string): Promise<void> {
  requireActive(actor);
  const row = await opportunityRepo.findBySlug(slug);
  if (!row || row.status !== "PUBLISHED") throw notFound("Peluang tidak ditemukan");
  await withTransaction((tx) => opportunityRepo.save(actor.id, row.id, tx));
}

export async function unsaveOpportunity(actor: Actor, slug: string): Promise<void> {
  requireActive(actor);
  const row = await opportunityRepo.findBySlug(slug);
  if (!row) return;
  await withTransaction((tx) => opportunityRepo.unsave(actor.id, row.id, tx));
}
