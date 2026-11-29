import { Router } from "express";
import * as ctrl from "../controllers/mentor.controller";
import { authenticate } from "../middleware/auth";
import { rateLimit } from "../middleware/rate-limit";

export const router = Router();

router.get("/profile", authenticate, ctrl.myMentorProfile);
router.get("/quota", authenticate, ctrl.quota);
router.get("/sessions", authenticate, ctrl.listSessions);
router.post("/sessions", authenticate, rateLimit("mentoring-request", 30, 3600), ctrl.requestSession);
router.post("/sessions/:id/confirm", authenticate, ctrl.confirmSession);
router.post("/sessions/:id/decline", authenticate, ctrl.declineSession);
router.post("/sessions/:id/cancel", authenticate, ctrl.cancelSession);
router.post("/sessions/:id/complete", authenticate, ctrl.completeSession);
router.put("/availability", authenticate, ctrl.updateAvailability);
