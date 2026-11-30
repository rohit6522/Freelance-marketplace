import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import {
  isRazorpayConfigured,
  verifyRazorpaySignature,
  createRazorpayOrder,
} from "../src/services/razorpay.service.js";

describe("Razorpay Service Specifications", () => {
  it("detects whether keys are configured correctly", () => {
    const origId = process.env.RAZORPAY_KEY_ID;
    const origSec = process.env.RAZORPAY_KEY_SECRET;

    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    assert.equal(isRazorpayConfigured(), false);

    process.env.RAZORPAY_KEY_ID = "rzp_test_123";
    process.env.RAZORPAY_KEY_SECRET = "secret_123";
    assert.equal(isRazorpayConfigured(), true);

    // restore
    if (origId) process.env.RAZORPAY_KEY_ID = origId;
    else delete process.env.RAZORPAY_KEY_ID;
    if (origSec) process.env.RAZORPAY_KEY_SECRET = origSec;
    else delete process.env.RAZORPAY_KEY_SECRET;
  });

  it("verifies valid HMAC-SHA256 signature correctly", () => {
    const origSec = process.env.RAZORPAY_KEY_SECRET;
    process.env.RAZORPAY_KEY_SECRET = "test_secret_key_123";

    const orderId = "order_N123456789";
    const paymentId = "pay_P987654321";
    const payload = `${orderId}|${paymentId}`;
    const validSignature = crypto
      .createHmac("sha256", "test_secret_key_123")
      .update(payload)
      .digest("hex");

    const result = verifyRazorpaySignature({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: validSignature,
    });
    assert.equal(result, true);

    const tampered = verifyRazorpaySignature({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: "tampered_signature_hex",
    });
    assert.equal(tampered, false);

    const empty = verifyRazorpaySignature({
      razorpay_order_id: "",
      razorpay_payment_id: paymentId,
      razorpay_signature: validSignature,
    });
    assert.equal(empty, false);

    if (origSec) process.env.RAZORPAY_KEY_SECRET = origSec;
    else delete process.env.RAZORPAY_KEY_SECRET;
  });

  it("rejects order creation when amount is 0 or negative", async () => {
    const origId = process.env.RAZORPAY_KEY_ID;
    const origSec = process.env.RAZORPAY_KEY_SECRET;
    process.env.RAZORPAY_KEY_ID = "rzp_test_123";
    process.env.RAZORPAY_KEY_SECRET = "test_secret_key_123";

    await assert.rejects(
      () => createRazorpayOrder({ amount: 0 }),
      /Invalid order amount/
    );

    await assert.rejects(
      () => createRazorpayOrder({ amount: -500 }),
      /Invalid order amount/
    );

    if (origId) process.env.RAZORPAY_KEY_ID = origId;
    else delete process.env.RAZORPAY_KEY_ID;
    if (origSec) process.env.RAZORPAY_KEY_SECRET = origSec;
    else delete process.env.RAZORPAY_KEY_SECRET;
  });
});
