import test from "node:test";
import assert from "node:assert/strict";
import { NOTIFICATION_TYPES, Notification } from "../src/models/Notification.js";

test("In-App Notification Specifications", async (t) => {
  await t.test("NOTIFICATION_TYPES includes all essential workflow events", () => {
    assert.ok(NOTIFICATION_TYPES.includes("order_created"));
    assert.ok(NOTIFICATION_TYPES.includes("order_accepted"));
    assert.ok(NOTIFICATION_TYPES.includes("order_delivered"));
    assert.ok(NOTIFICATION_TYPES.includes("order_revision"));
    assert.ok(NOTIFICATION_TYPES.includes("order_completed"));
    assert.ok(NOTIFICATION_TYPES.includes("order_cancelled"));
    assert.ok(NOTIFICATION_TYPES.includes("order_disputed"));
    assert.ok(NOTIFICATION_TYPES.includes("custom_offer"));
    assert.ok(NOTIFICATION_TYPES.includes("system"));
  });

  await t.test("Notification schema validates required fields", async () => {
    const doc = new Notification({
      type: "order_created",
      title: "New Order",
      message: "A new order was placed",
      link: "/orders?order=123",
    });

    try {
      await doc.validate();
      assert.fail("Should have thrown validation error for missing user");
    } catch (error) {
      assert.ok(error.errors.user);
    }
  });

  await t.test("Notification schema defaults isRead to false", async () => {
    const doc = new Notification({
      user: "6740c0a9b1c2d3e4f5a6b7c8",
      type: "order_created",
      title: "Order Received",
      message: "Order placed successfully",
      link: "/orders?order=abc",
    });

    await doc.validate();
    assert.equal(doc.isRead, false);
    assert.equal(doc.type, "order_created");
  });

  await t.test("Notification schema rejects invalid notification types", async () => {
    const doc = new Notification({
      user: "6740c0a9b1c2d3e4f5a6b7c8",
      type: "invalid_type",
      title: "Invalid",
      message: "Testing invalid type",
    });

    try {
      await doc.validate();
      assert.fail("Should have thrown error for invalid type");
    } catch (error) {
      assert.ok(error.errors.type);
    }
  });
});
