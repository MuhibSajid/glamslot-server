import { Router } from "express";
import * as c from "../controllers/appointment.controller.js";
import { verifyJWT, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyJWT);

router.get("/slots", c.getSlots);
router.get("/mine", requireRole("customer"), c.myAppointments);
router.get("/", requireRole("admin"), c.allAppointments);

router.post("/", requireRole("customer"), c.createAppointment); // admins cannot book
router.patch("/:id/cancel", requireRole("customer"), c.customerCancel);
router.patch("/:id/confirm", requireRole("admin"), c.adminConfirm);
router.patch("/:id/admin-cancel", requireRole("admin"), c.adminCancel);

export default router;
