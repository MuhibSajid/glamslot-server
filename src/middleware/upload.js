import multer from "multer";
import { AppError } from "../utils/AppError.js";

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype) ? cb(null, true) : cb(new AppError("Only image files are allowed", 400)),
}).single("image");
