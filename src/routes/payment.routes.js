import { Router } from "express";
import * as c from "../controllers/payment.controller.js";
import { verifyJWT, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyJWT, requireRole("customer"));
router.post("/checkout/:appointmentId", c.createCheckoutSession);
router.get("/status/:appointmentId", c.paymentStatus);
router.get("/session/:sessionId", c.sessionLookup);
export default router;
