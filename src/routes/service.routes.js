import { Router } from "express";
import * as c from "../controllers/service.controller.js";
import { verifyJWT, requireRole } from "../middleware/auth.js";
import { optionalAuth } from "../middleware/optionalAuth.js";

const router = Router();

router.get("/", optionalAuth, c.listServices);
router.get("/categories", c.listCategories);
// Details are private: any signed-in (non-blocked) user
router.get("/:id", verifyJWT, c.getService);

router.post("/", verifyJWT, requireRole("admin"), c.createService);
router.put("/:id", verifyJWT, requireRole("admin"), c.updateService);
router.patch("/:id/status", verifyJWT, requireRole("admin"), c.toggleServiceStatus);
router.delete("/:id", verifyJWT, requireRole("admin"), c.deleteService);

export default router;
