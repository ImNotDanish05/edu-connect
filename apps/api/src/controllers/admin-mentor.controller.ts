import { EDUCATION_LEVELS, INTEREST_TAGS } from "@open-lms/types";
import type { Request, Response } from "express";
import { z } from "zod";
import { id, idParam, parse } from "../core/validate";
import { actorOf } from "../middleware/http";
import * as mentorSvc from "../services/mentor.service";

const upsertBody = z
  .object({
    id: id().optional(),
    userId: id().optional(),
    email: z.string().trim().email().optional(),
    headline: z.string().trim().min(1).max(120),
    bio: z.string().trim().max(2000).nullable().optional(),
    institution: z.string().trim().max(120).nullable().optional(),
    major: z.string().trim().max(120).nullable().optional(),
    isUndipPartner: z.boolean().optional(),
    deliveryMode: z.enum(["ONLINE", "OFFLINE", "HYBRID"]).optional(),
    specialties: z.array(z.string().trim().min(1).max(60)).max(12),
    interests: z.array(z.enum(INTEREST_TAGS)).max(10),
    educationLevels: z.array(z.enum(EDUCATION_LEVELS)).max(3),
    sessionMinutes: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(90)]).optional(),
    pricePerSession: z.number().int().min(0).optional(),
    isVerified: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export async function list(req: Request, res: Response) {
  res.json(await mentorSvc.adminListMentors(actorOf(req)));
}

export async function upsert(req: Request, res: Response) {
  res.json(await mentorSvc.adminUpsertMentor(actorOf(req), parse(upsertBody, req.body)));
}

export async function verify(req: Request, res: Response) {
  const { verified } = parse(z.object({ verified: z.boolean() }).strict(), req.body);
  res.json(await mentorSvc.adminSetMentorVerified(actorOf(req), parse(idParam, req.params).id, verified));
}

export async function active(req: Request, res: Response) {
  const { active: isActive } = parse(z.object({ active: z.boolean() }).strict(), req.body);
  res.json(await mentorSvc.adminSetMentorActive(actorOf(req), parse(idParam, req.params).id, isActive));
}
