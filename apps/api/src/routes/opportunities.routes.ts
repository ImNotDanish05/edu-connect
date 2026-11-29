import { Router } from "express";
import * as ctrl from "../controllers/opportunity.controller";
import { authenticate, optionalAuth } from "../middleware/auth";
import { rateLimit } from "../middleware/rate-limit";

export const router = Router();

router.get("/", optionalAuth, ctrl.list);
router.get("/:slug", optionalAuth, ctrl.detail);
router.put("/:slug/save", authenticate, rateLimit("opportunity-save", 300, 3600), ctrl.save);
router.delete("/:slug/save", authenticate, ctrl.unsave);
