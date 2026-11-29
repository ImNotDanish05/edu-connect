import { Router } from "express";
import * as ctrl from "../controllers/admin-opportunity.controller";
import { authenticate } from "../middleware/auth";

export const router = Router();

router.get("/", authenticate, ctrl.list);
router.post("/", authenticate, ctrl.create);
router.patch("/:id", authenticate, ctrl.update);
router.patch("/:id/verify", authenticate, ctrl.verify);
router.patch("/:id/publish", authenticate, ctrl.publish);
