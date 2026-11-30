import { Router } from "express";
import { query, body } from "express-validator";
import rateLimit from "express-rate-limit";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { uploadImage, uploadDeliverable } from "../middleware/upload.js";
import { uploadImageFile, uploadImageUrl, uploadDeliverableFile } from "../controllers/upload.controller.js";

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many uploads. Please try again later." },
});

// Order matters: authenticate and rate-limit BEFORE the file is buffered
router.post(
  "/image",
  protect, uploadLimiter,
  query("purpose").isIn(["gig", "portfolio"]).withMessage("purpose must be gig or portfolio"),
  validate, uploadImage, uploadImageFile
);
router.post(
  "/image-url",
  protect, uploadLimiter,
  body("url").trim().isURL({ require_protocol: true }).withMessage("Valid http(s) URL is required"),
  body("purpose").optional().isIn(["gig", "portfolio"]).withMessage("purpose must be gig or portfolio"),
  validate, uploadImageUrl
);
router.post("/file", protect, uploadLimiter, uploadDeliverable, uploadDeliverableFile);

export default router;