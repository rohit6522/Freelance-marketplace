import { User, Gig, Notification } from "../models/index.js";
import { env } from "../config/env.js";
import { sendEmail } from "./email.service.js";
import { orderNotificationEmail, newMessageEmail } from "./emailTemplates.js";
import { emitNotification } from "../realtime/socket.js";

/**
 * Creates an in-app notification in MongoDB and broadcasts it via Socket.IO.
 */
export async function createInAppNotification({ userId, type, title, message, link = "/orders", metadata = {} }) {
  try {
    if (!userId) return null;
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
      metadata,
    });
    emitNotification(userId, notification);
    return notification;
  } catch (err) {
    console.warn("[notification] In-app notification creation error:", err.message);
    return null;
  }
}

/**
 * Asynchronously notify participants about an order status change via both in-app notification and email.
 */
export async function notifyOrderNotification(order, status, actionDetails = null) {
  try {
    if (!order) return;

    // Load full client, freelancer, and gig details
    const [client, freelancer, gig] = await Promise.all([
      User.findById(order.client).select("firstName email emailNotifications").lean(),
      User.findById(order.freelancer).select("firstName email emailNotifications").lean(),
      Gig.findById(order.gig).select("title").lean(),
    ]);

    const gigTitle = gig?.title || order.packageSnapshot?.title || "Custom Order";
    const orderUrl = `${env.clientUrl}/orders?order=${order._id}`;
    const price = order.packageSnapshot?.price || order.price || 0;
    const formattedPrice = `INR ${Number(price).toLocaleString("en-IN")}`;

    // 1. IN-APP NOTIFICATIONS
    if (status === "created" && freelancer) {
      createInAppNotification({
        userId: freelancer._id,
        type: "order_created",
        title: `New Order Placed: #${order.orderNumber}`,
        message: `${client?.firstName || "A client"} placed an order for "${gigTitle}" (${formattedPrice}).`,
        link: `/orders?order=${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }).catch(() => {});
    } else if (status === "accepted" && client) {
      createInAppNotification({
        userId: client._id,
        type: "order_accepted",
        title: `Order Accepted: #${order.orderNumber}`,
        message: `${freelancer?.firstName || "Seller"} accepted your order. The delivery countdown has started!`,
        link: `/orders?order=${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }).catch(() => {});
    } else if (status === "delivered" && client) {
      createInAppNotification({
        userId: client._id,
        type: "order_delivered",
        title: `Work Delivered: #${order.orderNumber}`,
        message: `${freelancer?.firstName || "Seller"} has delivered files. Please inspect and approve or request a revision.`,
        link: `/orders?order=${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }).catch(() => {});
    } else if (status === "revision_requested" && freelancer) {
      createInAppNotification({
        userId: freelancer._id,
        type: "order_revision",
        title: `Revision Requested: #${order.orderNumber}`,
        message: `${client?.firstName || "Client"} requested a revision: "${(actionDetails?.message || "").slice(0, 100)}"`,
        link: `/orders?order=${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }).catch(() => {});
    } else if (status === "completed" && freelancer) {
      createInAppNotification({
        userId: freelancer._id,
        type: "order_completed",
        title: `Funds Released: #${order.orderNumber}`,
        message: `Milestone approved! ${formattedPrice} has been released from escrow for order #${order.orderNumber}.`,
        link: `/orders?order=${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }).catch(() => {});
    } else if (status === "cancelled") {
      if (client) {
        createInAppNotification({
          userId: client._id,
          type: "order_cancelled",
          title: `Order Cancelled: #${order.orderNumber}`,
          message: `Order #${order.orderNumber} was cancelled and escrow refund was issued.`,
          link: `/orders?order=${order._id}`,
          metadata: { orderId: order._id, orderNumber: order.orderNumber },
        }).catch(() => {});
      }
      if (freelancer) {
        createInAppNotification({
          userId: freelancer._id,
          type: "order_cancelled",
          title: `Order Cancelled: #${order.orderNumber}`,
          message: `Order #${order.orderNumber} was cancelled.`,
          link: `/orders?order=${order._id}`,
          metadata: { orderId: order._id, orderNumber: order.orderNumber },
        }).catch(() => {});
      }
    } else if (status === "disputed") {
      const otherId = String(actionDetails?.raisedBy) === String(order.client) ? order.freelancer : order.client;
      createInAppNotification({
        userId: otherId,
        type: "order_disputed",
        title: `Dispute Raised: #${order.orderNumber}`,
        message: `A dispute was raised for order #${order.orderNumber}. Funds are locked in escrow under admin review.`,
        link: `/orders?order=${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
      }).catch(() => {});
    }

    // 2. EMAIL NOTIFICATIONS (governed by user.emailNotifications)
    let target = null;
    if (status === "created" || status === "revision_requested" || status === "completed") {
      target = freelancer;
    } else if (status === "accepted" || status === "delivered") {
      target = client;
    } else if (status === "cancelled") {
      const recipients = [client, freelancer].filter(
        (u) => u && u.email && u.emailNotifications !== false
      );
      for (const recipient of recipients) {
        sendEmail({
          to: recipient.email,
          ...orderNotificationEmail({
            recipientName: recipient.firstName,
            orderNumber: order.orderNumber,
            gigTitle,
            status,
            price,
            actionDetails,
            orderUrl,
          }),
        }).catch((err) => console.warn("[notification] Order cancel email error:", err.message));
      }
      return;
    }

    if (target && target.email && target.emailNotifications !== false) {
      await sendEmail({
        to: target.email,
        ...orderNotificationEmail({
          recipientName: target.firstName,
          orderNumber: order.orderNumber,
          gigTitle,
          status,
          price,
          actionDetails,
          orderUrl,
        }),
      });
    }
  } catch (err) {
    console.warn("[notification] Order notification error:", err.message);
  }
}

/**
 * Asynchronously notify the recipient about a new direct chat message via email.
 */
export async function notifyMessageNotification({ conversation, sender, text }) {
  try {
    if (!conversation || !sender) return;
    const recipientId = conversation.participants.find((p) => String(p._id || p) !== String(sender._id || sender));
    if (!recipientId) return;

    const recipient = await User.findById(recipientId).select("firstName email emailNotifications").lean();
    if (recipient && recipient.email && recipient.emailNotifications !== false) {
      await sendEmail({
        to: recipient.email,
        ...newMessageEmail({
          recipientName: recipient.firstName,
          senderName: sender.firstName || "A GigCraft member",
          messageSnippet: (text || "Sent an attachment").slice(0, 200),
          conversationUrl: `${env.clientUrl}/messages`,
        }),
      });
    }
  } catch (err) {
    console.warn("[notification] Message notification error:", err.message);
  }
}
