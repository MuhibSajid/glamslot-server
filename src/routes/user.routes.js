import { Router } from "express";
import * as c from "../controllers/user.controller.js";
import { verifyJWT, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyJWT);

router.get("/me", c.getMe);
router.patch("/me", c.updateMe); // only your own profile, whitelisted fields

router.get("/", requireRole("admin"), c.listCustomers);
router.patch("/:id/block", requireRole("admin"), c.blockUser);
router.patch("/:id/unblock", requireRole("admin"), c.unblockUser);

export default router;
