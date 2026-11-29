import { Router } from "express";
import * as ctrl from "../controllers/mentor.controller";
import { optionalAuth } from "../middleware/auth";

export const router = Router();

router.get("/", optionalAuth, ctrl.listMentors);
router.get("/:username", optionalAuth, ctrl.mentorDetail);
router.get("/:username/slots", optionalAuth, ctrl.mentorSlots);
