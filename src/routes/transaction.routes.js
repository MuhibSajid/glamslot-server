import { Router } from "express";
import { myTransactions, allTransactions } from "../controllers/transaction.controller.js";
import { verifyJWT, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyJWT);
router.get("/mine", requireRole("customer"), myTransactions);
router.get("/", requireRole("admin"), allTransactions); // GET only: transactions are never editable
export default router;
