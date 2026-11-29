import { Router } from "express";
import * as ctrl from "../controllers/admin-mentor.controller";
import { authenticate } from "../middleware/auth";

export const router = Router();

router.get("/mentors", authenticate, ctrl.list);
router.post("/mentors", authenticate, ctrl.upsert);
router.patch("/mentors/:id/verify", authenticate, ctrl.verify);
router.patch("/mentors/:id/active", authenticate, ctrl.active);
