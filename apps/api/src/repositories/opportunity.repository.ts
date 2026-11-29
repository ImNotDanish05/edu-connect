import type { EducationLevel, OpportunityKind, OpportunityStatus } from "@open-lms/types";
import { sql, type Insertable, type Updateable } from "kysely";
import { db, type Executor } from "../db/kysely";
import type { Opportunities } from "../db/types";
import { atKey, olderThan, type TimeKey } from "./keyset";

export interface OpportunityRow {
  id: string;
  slug: string;
  kind: OpportunityKind;
  title: string;
  organizer: string;
  summary: string;
  description: string;
  requirements: string[];
  benefits: string[];
  education_levels: EducationLevel[];
  tags: string[];
  location: string | null;
  registration_url: string;
  source_url: string | null;
  opens_at: Date | null;
  deadline_at: Date;
  is_verified: boolean;
  status: OpportunityStatus;
  save_count: number;
  created_at: Date;
  _at?: string;
}

const OPP_COLUMNS = [
  "o.id",
  "o.slug",
  "o.kind",
  "o.title",
  "o.organizer",
  "o.summary",
  "o.description",
  "o.requirements",
  "o.benefits",
  "o.education_levels",
  "o.tags",
  "o.location",
  "o.registration_url",
  "o.source_url",
  "o.opens_at",
  "o.deadline_at",
  "o.is_verified",
  "o.status",
  "o.save_count",
  "o.created_at",
] as const;

export class OpportunityRepository {
  async listPublic(
    opts: {
      kind?: OpportunityKind;
      level?: EducationLevel;
      q?: string;
      savedOnly?: boolean;
      viewerId?: string | null;
      cursor?: TimeKey | null;
      limit: number;
    },
    exec: Executor = db,
  ): Promise<OpportunityRow[]> {
    let query = exec
      .selectFrom("opportunities as o")
      .select([...OPP_COLUMNS])
      .select(atKey("o.deadline_at"))
      .where("o.status", "=", "PUBLISHED")
      .where("o.deadline_at", ">", new Date());

    if (opts.kind) query = query.where("o.kind", "=", opts.kind);
    if (opts.level) query = query.where(sql<boolean>`${opts.level}::education_level = ANY(o.education_levels)`);
    if (opts.q?.trim()) {
      const pattern = `%${opts.q.trim()}%`;
      query = query.where(sql<boolean>`(o.title ILIKE ${pattern} OR o.organizer ILIKE ${pattern} OR o.summary ILIKE ${pattern})`);
    }
    if (opts.savedOnly && opts.viewerId) {
      query = query.where(sql<boolean>`EXISTS (SELECT 1 FROM saved_opportunities so WHERE so.opportunity_id = o.id AND so.user_id = ${opts.viewerId})`);
    }
    if (opts.cursor) {
      query = query.where(
        sql<boolean>`(o.deadline_at > ${opts.cursor.at}::timestamptz OR (o.deadline_at = ${opts.cursor.at}::timestamptz AND o.id > ${opts.cursor.id}))`,
      );
    }

    return (await query.orderBy("o.deadline_at", "asc").orderBy("o.id", "asc").limit(opts.limit + 1).execute()) as OpportunityRow[];
  }

  findBySlug(slug: string, exec: Executor = db): Promise<OpportunityRow | undefined> {
    return exec.selectFrom("opportunities as o").select([...OPP_COLUMNS]).where("o.slug", "=", slug).executeTakeFirst() as Promise<OpportunityRow | undefined>;
  }

  findById(id: string, exec: Executor = db): Promise<OpportunityRow | undefined> {
    return exec.selectFrom("opportunities as o").select([...OPP_COLUMNS]).where("o.id", "=", id).executeTakeFirst() as Promise<OpportunityRow | undefined>;
  }

  listAllAdmin(exec: Executor = db): Promise<OpportunityRow[]> {
    return exec
      .selectFrom("opportunities as o")
      .select([...OPP_COLUMNS])
      .orderBy("o.created_at", "desc")
      .orderBy("o.id", "desc")
      .execute() as Promise<OpportunityRow[]>;
  }

  async savedSet(userId: string, opportunityIds: readonly string[], exec: Executor = db): Promise<Set<string>> {
    if (!opportunityIds.length) return new Set();
    const rows = await exec
      .selectFrom("saved_opportunities")
      .select("opportunity_id")
      .where("user_id", "=", userId)
      .where("opportunity_id", "in", [...new Set(opportunityIds)])
      .execute();
    return new Set(rows.map((r) => r.opportunity_id));
  }

  async save(userId: string, opportunityId: string, exec: Executor = db): Promise<void> {
    const inserted = await exec
      .insertInto("saved_opportunities")
      .values({ user_id: userId, opportunity_id: opportunityId })
      .onConflict((oc) => oc.columns(["user_id", "opportunity_id"]).doNothing())
      .executeTakeFirst();
    if (Number(inserted.numInsertedOrUpdatedRows) > 0) {
      await exec
        .updateTable("opportunities")
        .set((eb) => ({ save_count: eb("save_count", "+", 1), updated_at: new Date() }))
        .where("id", "=", opportunityId)
        .execute();
    }
  }

  async unsave(userId: string, opportunityId: string, exec: Executor = db): Promise<void> {
    const deleted = await exec
      .deleteFrom("saved_opportunities")
      .where("user_id", "=", userId)
      .where("opportunity_id", "=", opportunityId)
      .executeTakeFirst();
    if (Number(deleted.numDeletedRows) > 0) {
      await exec
        .updateTable("opportunities")
        .set({ save_count: sql`GREATEST(0, save_count - 1)`, updated_at: new Date() })
        .where("id", "=", opportunityId)
        .execute();
    }
  }

  listSavedByUser(userId: string, cursor: TimeKey | null, limit: number, exec: Executor = db): Promise<(OpportunityRow & { _at: string })[]> {
    return exec
      .selectFrom("saved_opportunities as s")
      .innerJoin("opportunities as o", "o.id", "s.opportunity_id")
      .select([...OPP_COLUMNS])
      .select(atKey("s.created_at"))
      .where("s.user_id", "=", userId)
      .where("o.status", "=", "PUBLISHED")
      .where(olderThan("s.created_at", "s.opportunity_id", cursor))
      .orderBy("s.created_at", "desc")
      .orderBy("s.opportunity_id", "desc")
      .limit(limit + 1)
      .execute() as Promise<(OpportunityRow & { _at: string })[]>;
  }

  insert(row: Insertable<Opportunities>, exec: Executor = db) {
    return exec.insertInto("opportunities").values(row).returningAll().executeTakeFirstOrThrow();
  }

  update(id: string, patch: Updateable<Opportunities>, exec: Executor = db) {
    return exec
      .updateTable("opportunities")
      .set({ ...patch, updated_at: new Date() })
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirst();
  }
}

export const opportunityRepo = new OpportunityRepository();
