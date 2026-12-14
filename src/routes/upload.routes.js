import { Router } from "express";
import { verifyJWT, requireRole } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { uploadToImgBB } from "../utils/imgbb.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

const router = Router();

// Any signed-in user can upload an image (profile photo / service image) -> returns hosted URL
router.post(
  "/",
  verifyJWT,
  uploadImage,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError("No image provided", 400);
    const url = await uploadToImgBB(req.file.buffer, req.file.originalname);
    res.status(201).json({ success: true, url });
  })
);

export default router;
