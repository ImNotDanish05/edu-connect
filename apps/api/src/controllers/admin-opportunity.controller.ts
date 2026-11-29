import { EDUCATION_LEVELS } from "@open-lms/types";
import type { Request, Response } from "express";
import { z } from "zod";
import { idParam, parse } from "../core/validate";
import { actorOf } from "../middleware/http";
import * as adminOpp from "../services/admin-opportunity.service";

const oppBody = z
  .object({
    slug: z.string().trim().min(1).max(120).optional(),
    kind: z.enum(["SCHOLARSHIP", "COMPETITION"]),
    title: z.string().trim().min(3).max(160),
    organizer: z.string().trim().min(1).max(120),
    summary: z.string().trim().min(1).max(300),
    description: z.string().trim().min(1).max(10000),
    requirements: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
    benefits: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
    educationLevels: z.array(z.enum(EDUCATION_LEVELS)).max(3),
    tags: z.array(z.string().trim().min(1).max(50)).max(12).optional(),
    location: z.string().trim().max(120).nullable().optional(),
    registrationUrl: z.string().trim().min(5).max(500),
    sourceUrl: z.string().trim().max(500).nullable().optional(),
    opensAt: z.string().datetime({ offset: true }).nullable().optional(),
    deadlineAt: z.string().datetime({ offset: true }),
    isVerified: z.boolean().optional(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  })
  .strict();

export async function list(req: Request, res: Response) {
  res.json(await adminOpp.listAdminOpportunities(actorOf(req)));
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await adminOpp.createOpportunity(actorOf(req), parse(oppBody, req.body)));
}

export async function update(req: Request, res: Response) {
  res.json(await adminOpp.updateOpportunity(actorOf(req), parse(idParam, req.params).id, parse(oppBody.partial().strict(), req.body)));
}

export async function verify(req: Request, res: Response) {
  const { verified } = parse(z.object({ verified: z.boolean() }).strict(), req.body);
  res.json(await adminOpp.setOpportunityVerified(actorOf(req), parse(idParam, req.params).id, verified));
}

export async function publish(req: Request, res: Response) {
  const { status } = parse(z.object({ status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]) }).strict(), req.body);
  res.json(await adminOpp.setOpportunityStatus(actorOf(req), parse(idParam, req.params).id, status));
}
