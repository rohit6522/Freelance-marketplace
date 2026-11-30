import { Gig, Payment, User } from "../models/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import {
  createRazorpayOrder,
  isRazorpayConfigured,
} from "../services/razorpay.service.js";

// GET /api/payments/razorpay/config
export const getRazorpayConfig = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    configured: isRazorpayConfigured(),
    keyId: process.env.RAZORPAY_KEY_ID || null,
  });
});

// POST /api/payments/razorpay/order  (client)
export const createRazorpayOrderHandler = asyncHandler(async (req, res) => {
  const { gigId, tier, addonIds = [] } = req.body;

  if (req.user.role !== "client") {
    throw new ApiError(403, "Only clients can initiate checkout orders");
  }

  const gig = await Gig.findById(gigId);
  if (!gig || gig.status !== "published") {
    throw new ApiError(404, "Gig not found or unavailable");
  }
  if (String(gig.freelancer) === String(req.user._id)) {
    throw new ApiError(400, "You cannot purchase your own gig");
  }

  const seller = await User.findById(gig.freelancer).select("isActive");
  if (!seller?.isActive) {
    throw new ApiError(404, "Gig seller account is unavailable");
  }

  const pkg = gig.packages?.[tier];
  if (!pkg) {
    throw new ApiError(400, "Invalid package tier selected");
  }

  const selectedAddons = (gig.addons || []).filter((a) =>
    (addonIds || []).map(String).includes(String(a._id))
  );
  const addonsPrice = selectedAddons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
  const finalPrice = pkg.price + addonsPrice;

  const rzpOrder = await createRazorpayOrder({
    amount: finalPrice,
    currency: "INR",
    receipt: `order_${String(gigId).slice(-6)}_${Date.now().toString().slice(-6)}`,
    notes: {
      gigId: String(gigId),
      tier,
      clientId: String(req.user._id),
      freelancerId: String(gig.freelancer),
    },
  });

  res.status(200).json({
    success: true,
    keyId: rzpOrder.keyId,
    orderId: rzpOrder.orderId,
    amount: rzpOrder.amount, // in paise
    currency: rzpOrder.currency,
    displayPrice: finalPrice,
  });
});

// GET /api/payments/mine
// Client: what they paid.  Freelancer: what they earned. Powers the Earnings / vault widgets.
export const myPayments = asyncHandler(async (req, res) => {
  const side = req.user.role === "client" ? "payer" : "payee";
  const match = { [side]: req.user._id };

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const [payments, total, grouped] = await Promise.all([
    Payment.find(match)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: "order",
        select: "orderNumber status packageSnapshot.title gig",
        populate: { path: "gig", select: "title" },
      })
      .lean(),
    Payment.countDocuments(match),
    Payment.aggregate([{ $match: match }, { $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } }]),
  ]);

  const summary = { held: 0, released: 0, refunded: 0, pending: 0, failed: 0 };
  grouped.forEach((g) => (summary[g._id] = g.amount));

  res.json({
    success: true,
    isSimulated: true,
    summary, // held = in simulated escrow, released = paid out / spent
    payments,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});