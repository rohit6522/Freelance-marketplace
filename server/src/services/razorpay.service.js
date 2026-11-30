import Razorpay from "razorpay";
import crypto from "crypto";
import { ApiError } from "../utils/ApiError.js";

let razorpayClientInstance = null;

export function getRazorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    return null;
  }

  if (!razorpayClientInstance) {
    razorpayClientInstance = new Razorpay({ key_id, key_secret });
  }

  return razorpayClientInstance;
}

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function createRazorpayOrder({ amount, currency = "INR", receipt, notes = {} }) {
  const client = getRazorpayClient();
  if (!client) {
    throw new ApiError(
      503,
      "Razorpay is not configured on the server. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env."
    );
  }

  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    throw new ApiError(400, "Invalid order amount for Razorpay checkout");
  }

  // Razorpay expects smallest currency unit: paise for INR (1 INR = 100 paise)
  const amountInPaise = Math.round(numericAmount * 100);

  const options = {
    amount: amountInPaise,
    currency: currency.toUpperCase(),
    receipt: receipt ? String(receipt).slice(0, 40) : `rcpt_${Date.now()}`,
    notes,
  };

  const order = await client.orders.create(options);
  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  };
}

export function verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new ApiError(500, "Razorpay secret key is not configured on the server");
  }

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return false;
  }

  const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  return generatedSignature === razorpay_signature;
}
