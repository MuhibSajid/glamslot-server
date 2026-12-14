import { Router } from "express";
import { adminStats, customerStats } from "../controllers/stats.controller.js";
import { verifyJWT, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyJWT);
router.get("/admin", requireRole("admin"), adminStats);
router.get("/customer", requireRole("customer"), customerStats);
export default router;
