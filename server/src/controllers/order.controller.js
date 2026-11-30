import { Order, Gig, Payment, Review, ORDER_STATUSES, User } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { pick } from "../utils/pick.js";
import { runInTransaction } from "../utils/transaction.js";
import { createSimulatedPayment, releasePayment, refundPayment } from "../services/payment.service.js";
import { applyTransition, revisionsLeft, nextStatusesFor } from "../services/order.service.js";
import { recalcGigStats, recalcFreelancerStats } from "../services/rating.service.js";
import { notifyOrderUpdated } from "../realtime/socket.js";
import { notifyOrderNotification } from "../services/notification.service.js";
import { generateInvoicePdf } from "../services/invoice.service.js";
import { verifyRazorpaySignature } from "../services/razorpay.service.js";

const csv = (v) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

// Loads an order and works out whether the user is its client or freelancer.
// Non-participants get a 404 so order ids can't be probed.
async function loadOrder(id, user, session) {
  const order = await Order.findById(id).session(session || null);
  if (!order) throw new ApiError(404, "Order not found");
  const uid = String(user._id);
  const isAdmin = user.role === "admin";
  const role = String(order.client) === uid ? "client" : String(order.freelancer) === uid ? "freelancer" : isAdmin ? "admin" : null;
  if (!role) throw new ApiError(404, "Order not found");
  return { order, role };
}

// ---------------------------------------------------------------------------
// POST /api/orders  (client) - checkout: price comes from the gig, never the request
// ---------------------------------------------------------------------------
export const createOrder = asyncHandler(async (req, res) => {
  const {
    gigId,
    tier,
    requirements,
    expectedPrice,
    addonIds = [],
    paymentMethod = "simulated",
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  } = req.body;
  const idempotencyKey = req.get("Idempotency-Key") || undefined;

  // If Razorpay payment method is chosen, verify cryptographic signature first
  if (paymentMethod === "razorpay") {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw new ApiError(400, "Razorpay payment verification parameters are required.");
    }
    const valid = verifyRazorpaySignature({
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    });
    if (!valid) {
      throw new ApiError(400, "Invalid Razorpay payment verification signature.");
    }
  }

  // The same checkout request sent again (double-click, retry, second tab) returns the first order instead of creating another
  const replayIfSeen = async () => {
    if (!idempotencyKey) return false;
    const prior = await Order.findOne({ client: req.user._id, idempotencyKey });
    if (!prior) return false;
    if (String(prior.gig) !== String(gigId) || prior.packageTier !== tier) {
      throw new ApiError(409, "This Idempotency-Key was already used for a different order");
    }
    const payment = await Payment.findOne({ order: prior._id }).lean();
    res.status(200).json({
      success: true,
      order: prior,
      payment,
      replayed: true,
      notice: payment?.provider === "razorpay" ? "Razorpay test payment held in Escrow." : "Simulated payment: no real money was charged.",
    });
    return true;
  };
  if (await replayIfSeen()) return;

  const gig = await Gig.findById(gigId);
  if (!gig || gig.status !== "published") throw new ApiError(404, "Gig not found or unavailable");
  if (String(gig.freelancer) === String(req.user._id)) throw new ApiError(400, "You cannot order your own gig");
  const seller = await User.findById(gig.freelancer).select("isActive");
  if (!seller?.isActive) throw new ApiError(404, "Gig not found or unavailable");

  const p = gig.packages[tier];
  const selectedAddons = (gig.addons || []).filter((a) => (addonIds || []).map(String).includes(String(a._id)));
  const addonsPrice = selectedAddons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
  const addonsDays = selectedAddons.reduce((sum, a) => sum + (Number(a.deliveryDays) || 0), 0);
  const finalPrice = p.price + addonsPrice;
  const finalDays = p.deliveryDays + addonsDays;

  // The price the buyer saw is only a staleness check. The amount charged always comes from the gig.
  if (expectedPrice !== undefined && Number(expectedPrice) !== finalPrice) {
    throw new ApiError(409, "The price of this package changed while you were ordering. Reload the page to see the current price.");
  }

  let created;
  try {
    created = await runInTransaction(async (session) => {
      const order = new Order({
        gig: gig._id,
        client: req.user._id,
        freelancer: gig.freelancer,
        packageTier: tier,
        packageSnapshot: {
          title: p.title,
          price: finalPrice,
          deliveryDays: finalDays,
          revisions: p.revisions,
          features: [...p.features, ...selectedAddons.map((a) => `Add-on: ${a.title}`)],
        },
        addons: selectedAddons.map((a) => ({ title: a.title, price: a.price, deliveryDays: a.deliveryDays })),
        price: finalPrice,
        requirements,
        attachments: (req.body.attachments || []).map((f) => pick(f, ["url", "name", "size", "publicId"])),
        status: "pending",
        idempotencyKey,
        statusHistory: [{ status: "pending", by: req.user._id, note: "Order placed" }],
      });
      await order.save({ session });

      let payment;
      if (paymentMethod === "razorpay") {
        payment = new Payment({
          order: order._id,
          payer: order.client,
          payee: order.freelancer,
          amount: order.price,
          currency: "INR",
          status: "held",
          provider: "razorpay",
          isSimulated: true, // test mode
          transactionRef: razorpayPaymentId,
          razorpayOrderId,
          razorpayPaymentId,
        });
        await payment.save({ session });
      } else {
        payment = await createSimulatedPayment({ order, session });
      }

      return { order, payment };
    });
  } catch (err) {
    // Two identical requests at the same moment: the unique index lets one through and the other gets its result
    if (err.code === 11000 && (await replayIfSeen())) return;
    throw err;
  }

  notifyOrderUpdated(created.order);
  notifyOrderNotification(created.order, "created").catch(() => {});
  res.status(201).json({
    success: true,
    order: created.order,
    payment: created.payment,
    notice: paymentMethod === "razorpay" ? "Razorpay test payment held in Escrow." : "Simulated payment: no real money was charged.",
  });
});

// ---------------------------------------------------------------------------
// GET /api/orders  (own orders, role-aware) + status counts for the tabs
// ---------------------------------------------------------------------------
export const listOrders = asyncHandler(async (req, res) => {
  const side = req.user.role === "client" ? "client" : "freelancer";
  const base = { [side]: req.user._id };
  const filter = { ...base };

  const statuses = csv(req.query.status).filter((s) => ORDER_STATUSES.includes(s));
  if (statuses.length) filter.status = { $in: statuses };

  const q = (req.query.q || "").trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const gigIds = await Gig.distinct("_id", { title: rx });
    filter.$or = [{ orderNumber: rx }, { gig: { $in: gigIds } }];
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const [orders, total, grouped] = await Promise.all([
    Order.find(filter)
      .select("-deliveries -statusHistory -attachments")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("gig", "title images")
      .populate("client", "firstName lastName avatar companyName")
      .populate("freelancer", "firstName lastName avatar")
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([{ $match: base }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);

  const counts = { all: 0 };
  ORDER_STATUSES.forEach((s) => (counts[s] = 0));
  grouped.forEach((g) => {
    counts[g._id] = g.n;
    counts.all += g.n;
  });

  res.json({ success: true, orders, counts, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

// ---------------------------------------------------------------------------
// GET /api/orders/:id
// ---------------------------------------------------------------------------
export const getOrder = asyncHandler(async (req, res) => {
  const { order, role } = await loadOrder(req.params.id, req.user);

  const [payment, review] = await Promise.all([
    Payment.findOne({ order: order._id }).lean(),
    Review.findOne({ order: order._id }).lean(),
  ]);

  await order.populate([
    { path: "gig", select: "title images category" },
    { path: "client", select: "firstName lastName avatar companyName" },
    { path: "freelancer", select: "firstName lastName avatar" },
  ]);

  res.json({
    success: true,
    order,
    payment,
    review,
    role,
    permissions: {
      nextStatuses: nextStatusesFor(order, role),
      revisionsLeft: revisionsLeft(order), // null = unlimited
      canReview: role === "client" && order.status === "completed" && !review,
    },
  });
});

// ---------------------------------------------------------------------------
// GET /api/orders/:id/invoice  (PDF Invoice generation)
// ---------------------------------------------------------------------------
export const getOrderInvoice = asyncHandler(async (req, res) => {
  const { order } = await loadOrder(req.params.id, req.user);

  await order.populate([
    { path: "gig", select: "title category subcategory" },
    { path: "client", select: "firstName lastName email companyName" },
    { path: "freelancer", select: "firstName lastName email professionalTitle sellerLevel" },
  ]);

  const payment = await Payment.findOne({ order: order._id }).lean();

  const pdfBuffer = await generateInvoicePdf(order, payment);

  const filename = `gigcraft-invoice-${order.orderNumber || order._id}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", pdfBuffer.length);
  res.end(pdfBuffer);
});

// ---------------------------------------------------------------------------
// Status actions share one pattern: load -> validate transition -> mutate -> save
// ---------------------------------------------------------------------------
const act = (handler, after, eventName, getDetails) =>
  asyncHandler(async (req, res) => {
    const order = await runInTransaction(async (session) => {
      const { order, role } = await loadOrder(req.params.id, req.user, session);
      await handler({ order, role, req, session });
      await order.save({ session });
      return order;
    });
    if (after) await after(order);
    notifyOrderUpdated(order);
    if (eventName) {
      const details = typeof getDetails === "function" ? getDetails(req) : null;
      notifyOrderNotification(order, eventName, details).catch(() => {});
    }

    res.json({ success: true, order });
  });


// POST /api/orders/:id/accept  (freelancer)
export const acceptOrder = act(({ order, role, req }) => {
  applyTransition(order, role, "in_progress", req.user._id, "Order accepted");
  order.dueDate = new Date(Date.now() + order.packageSnapshot.deliveryDays * 24 * 60 * 60 * 1000);
}, null, "accepted");

// POST /api/orders/:id/deliver  (freelancer) - first delivery or re-delivery after a revision
export const deliverOrder = act(({ order, role, req }) => {
  applyTransition(order, role, "delivered", req.user._id, "Work delivered");
  order.deliveries.push({
    message: req.body.message,
    files: (req.body.files || []).map((f) => pick(f, ["url", "name", "size"])),
  });
}, null, "delivered");

// POST /api/orders/:id/revision  (client)
export const requestRevision = act(({ order, role, req }) => {
  applyTransition(order, role, "revision_requested", req.user._id, req.body.message);
  if (revisionsLeft(order) === 0) throw new ApiError(409, "No revisions left for this package");
  order.revisionsUsed += 1;
}, null, "revision_requested", (req) => req.body.message);

// POST /api/orders/:id/complete  (client) - releases the simulated escrow
export const completeOrder = act(
  async ({ order, role, req, session }) => {
    applyTransition(order, role, "completed", req.user._id, "Order accepted by client");
    order.completedAt = new Date();
    await releasePayment(order._id, session);
  },
  (order) => Promise.all([recalcGigStats(order.gig), recalcFreelancerStats(order.freelancer)]),
  "completed"
);

// POST /api/orders/:id/cancel  (client while pending; freelancer while pending/in progress/revision)
export const cancelOrder = act(async ({ order, role, req, session }) => {
  applyTransition(order, role, "cancelled", req.user._id, req.body.reason);
  order.cancelReason = req.body.reason;
  await refundPayment(order._id, session);
}, null, "cancelled", (req) => req.body.reason);

// POST /api/orders/:id/dispute  (client or freelancer on active order)
export const raiseDispute = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const order = await runInTransaction(async (session) => {
    const { order, role } = await loadOrder(req.params.id, req.user, session);
    if (!["in_progress", "delivered", "revision_requested"].includes(order.status)) {
      throw new ApiError(409, `Cannot raise a dispute on an order that is "${order.status}"`);
    }
    if (order.dispute?.status === "open") {
      throw new ApiError(409, "A dispute is already open for this order");
    }

    order.dispute = {
      status: "open",
      reason,
      raisedBy: req.user._id,
      raisedAt: new Date(),
      previousStatus: order.status,
    };
    order.status = "disputed";
    order.statusHistory.push({
      status: "disputed",
      by: req.user._id,
      note: `Dispute raised: ${reason}`,
      at: new Date(),
    });
    await order.save({ session });
    return order;
  });

  notifyOrderUpdated(order);
  notifyOrderNotification(order, "disputed", reason).catch(() => {});

  res.json({ success: true, order });
});