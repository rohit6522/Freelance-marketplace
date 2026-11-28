import test from "node:test";
import assert from "node:assert/strict";
import { generateInvoicePdf } from "../src/services/invoice.service.js";

test("Invoice PDF Generation Service", async (t) => {
  await t.test("generates a valid binary PDF buffer for a completed order", async () => {
    const mockOrder = {
      _id: "6740c0a9b1c2d3e4f5a6b7c8",
      orderNumber: "GC-AB12CD",
      createdAt: new Date("2026-11-20T10:00:00Z"),
      status: "completed",
      price: 8500,
      packageTier: "standard",
      packageSnapshot: {
        title: "Full Stack Dashboard MVP",
        price: 7000,
        deliveryDays: 5,
        revisions: 2,
        features: ["React Frontend", "Express API", "Authentication"],
      },
      addons: [
        {
          title: "Fast 24h Delivery",
          price: 1500,
          deliveryDays: 1,
        },
      ],
      requirements: "Build an interactive analytics dashboard with real-time websocket metrics.",
      client: {
        firstName: "Aarav",
        lastName: "Sharma",
        email: "aarav@example.com",
        companyName: "Sharma Tech Solutions",
      },
      freelancer: {
        firstName: "Rohit",
        lastName: "Kumar",
        email: "rohit@example.com",
        professionalTitle: "Senior Full Stack Architect",
        sellerLevel: "pro",
      },
      gig: {
        title: "I will develop a modern full stack dashboard application",
      },
    };

    const mockPayment = {
      status: "released",
      transactionId: "TXN-987654321",
    };

    const buffer = await generateInvoicePdf(mockOrder, mockPayment);

    assert.ok(Buffer.isBuffer(buffer), "Expected output to be a Node.js Buffer");
    assert.ok(buffer.length > 1000, "Expected PDF buffer to contain substantial data (>1KB)");

    // PDF files always begin with the magic header '%PDF-'
    const magicHeader = buffer.subarray(0, 5).toString("utf-8");
    assert.equal(magicHeader, "%PDF-", "PDF file must start with '%PDF-' magic bytes");
  });

  await t.test("generates a valid PDF when order has no addons and sparse profile data", async () => {
    const mockSparseOrder = {
      _id: "6740c0a9b1c2d3e4f5a6b7c9",
      orderNumber: "GC-0099XX",
      createdAt: new Date(),
      status: "pending",
      price: 2500,
      packageTier: "basic",
      packageSnapshot: {
        title: "Basic Consultation",
        price: 2500,
        deliveryDays: 2,
        revisions: 1,
      },
      addons: [],
      requirements: "Quick code review.",
      client: {
        firstName: "Priya",
        email: "priya@example.com",
      },
      freelancer: {
        firstName: "Vikram",
        email: "vikram@example.com",
      },
    };

    const buffer = await generateInvoicePdf(mockSparseOrder, null);

    assert.ok(Buffer.isBuffer(buffer));
    assert.ok(buffer.length > 1000);
    assert.equal(buffer.subarray(0, 5).toString("utf-8"), "%PDF-");
  });

  await t.test("handles refunded escrow status correctly without crashing", async () => {
    const mockRefundedOrder = {
      _id: "6740c0a9b1c2d3e4f5a6b7ca",
      orderNumber: "GC-REFUND1",
      createdAt: new Date(),
      status: "cancelled",
      price: 4000,
      packageTier: "standard",
      packageSnapshot: {
        title: "Logo & Brand Kit",
        price: 4000,
        deliveryDays: 3,
        revisions: 3,
      },
      addons: [],
      client: { firstName: "Karan", email: "karan@example.com" },
      freelancer: { firstName: "Ananya", email: "ananya@example.com" },
    };

    const mockPayment = {
      status: "refunded",
      transactionId: "TXN-REFUND-001",
    };

    const buffer = await generateInvoicePdf(mockRefundedOrder, mockPayment);

    assert.ok(Buffer.isBuffer(buffer));
    assert.ok(buffer.length > 1000);
    assert.equal(buffer.subarray(0, 5).toString("utf-8"), "%PDF-");
  });
});
