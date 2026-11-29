import { Router } from "express";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../controllers/notification.controller.js";
import { protect } from "../middleware/auth.js";
import { idRule } from "../validators/gig.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.get("/", getNotifications);
router.patch("/read-all", markAllNotificationsAsRead);
router.patch("/:id/read", idRule, validate, markNotificationAsRead);
router.delete("/:id", idRule, validate, deleteNotification);

export default router;
