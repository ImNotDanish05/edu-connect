import { EDUCATION_LEVELS } from "@open-lms/types";
import type { Request, Response } from "express";
import { z } from "zod";
import { pageQuery, parse } from "../core/validate";
import { actorOf } from "../middleware/http";
import * as oppSvc from "../services/opportunity.service";

const slugParam = z.object({ slug: z.string().min(1).max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/) }).strict();

const listQuery = pageQuery
  .extend({
    kind: z.enum(["SCHOLARSHIP", "COMPETITION"]).optional(),
    level: z.enum(EDUCATION_LEVELS).optional(),
    q: z.string().trim().max(100).optional(),
    saved: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
  })
  .strict();

export async function list(req: Request, res: Response) {
  res.json(await oppSvc.listOpportunities(req.actor ?? null, parse(listQuery, req.query)));
}

export async function detail(req: Request, res: Response) {
  res.json(await oppSvc.opportunityDetail(req.actor ?? null, parse(slugParam, req.params).slug));
}

export async function save(req: Request, res: Response) {
  await oppSvc.saveOpportunity(actorOf(req), parse(slugParam, req.params).slug);
  res.status(204).end();
}

export async function unsave(req: Request, res: Response) {
  await oppSvc.unsaveOpportunity(actorOf(req), parse(slugParam, req.params).slug);
  res.status(204).end();
}
