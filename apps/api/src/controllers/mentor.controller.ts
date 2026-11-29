import { EDUCATION_LEVELS, INTEREST_TAGS } from "@open-lms/types";
import type { Request, Response } from "express";
import { z } from "zod";
import { id, idParam, parse } from "../core/validate";
import { actorOf } from "../middleware/http";
import * as mentorSvc from "../services/mentor.service";
import * as sessionSvc from "../services/mentor-session.service";

const usernameParam = z.object({ username: z.string().min(2).max(60) }).strict();

const listQuery = z
  .object({
    q: z.string().trim().max(100).optional(),
    educationLevel: z.enum(EDUCATION_LEVELS).optional(),
    interest: z.enum(INTEREST_TAGS).optional(),
    undipOnly: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    sort: z.enum(["match", "sessions", "newest"]).optional(),
  })
  .strict();

const sessionsQuery = z
  .object({
    as: z.enum(["student", "mentor"]).optional(),
    status: z.enum(["PENDING", "CONFIRMED", "DECLINED", "CANCELED", "COMPLETED"]).optional(),
  })
  .strict();

const requestBody = z
  .object({
    mentorId: id(),
    scheduledAt: z.string().datetime({ offset: true }),
    topic: z.string().trim().min(3).max(120),
    message: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

const confirmBody = z.object({ meetingUrl: z.string().trim().min(5).max(500) }).strict();
const reasonBody = z.object({ reason: z.string().trim().max(300).nullable().optional() }).strict();

const availabilityBody = z
  .object({
    slots: z
      .array(
        z
          .object({
            weekday: z.number().int().min(0).max(6),
            startMinute: z.number().int().min(0).max(1439),
            endMinute: z.number().int().min(1).max(1440),
          })
          .strict(),
      )
      .max(42),
  })
  .strict();

export async function listMentors(req: Request, res: Response) {
  res.json(await mentorSvc.listMentors(req.actor ?? null, parse(listQuery, req.query)));
}

export async function mentorDetail(req: Request, res: Response) {
  res.json(await mentorSvc.mentorDetail(req.actor ?? null, parse(usernameParam, req.params).username));
}

export async function mentorSlots(req: Request, res: Response) {
  res.json(await mentorSvc.mentorSlots(parse(usernameParam, req.params).username));
}

export async function myMentorProfile(req: Request, res: Response) {
  res.json(await sessionSvc.myMentorProfile(actorOf(req)));
}

export async function quota(req: Request, res: Response) {
  res.json(await sessionSvc.getMentoringQuota(actorOf(req).id));
}

export async function listSessions(req: Request, res: Response) {
  res.json(await sessionSvc.listMySessions(actorOf(req), parse(sessionsQuery, req.query)));
}

export async function requestSession(req: Request, res: Response) {
  res.status(201).json(await sessionSvc.requestSession(actorOf(req), parse(requestBody, req.body)));
}

export async function confirmSession(req: Request, res: Response) {
  res.json(await sessionSvc.confirmSession(actorOf(req), parse(idParam, req.params).id, parse(confirmBody, req.body)));
}

export async function declineSession(req: Request, res: Response) {
  res.json(await sessionSvc.declineSession(actorOf(req), parse(idParam, req.params).id, parse(reasonBody, req.body)));
}

export async function cancelSession(req: Request, res: Response) {
  res.json(await sessionSvc.cancelSession(actorOf(req), parse(idParam, req.params).id, parse(reasonBody, req.body)));
}

export async function completeSession(req: Request, res: Response) {
  res.json(await sessionSvc.completeSession(actorOf(req), parse(idParam, req.params).id));
}

export async function updateAvailability(req: Request, res: Response) {
  res.json(await sessionSvc.updateMyAvailability(actorOf(req), parse(availabilityBody, req.body).slots));
}
