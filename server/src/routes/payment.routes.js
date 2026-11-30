import { Router } from "express";
import {
  myPayments,
  getRazorpayConfig,
  createRazorpayOrderHandler,
} from "../controllers/payment.controller.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();
router.get("/mine", protect, myPayments);
router.get("/razorpay/config", getRazorpayConfig);
router.post("/razorpay/order", protect, authorize("client"), createRazorpayOrderHandler);

export default router;