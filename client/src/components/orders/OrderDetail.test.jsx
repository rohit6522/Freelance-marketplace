// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import OrderDetail from "./OrderDetail";
import { orderService } from "../../services/orderService";

vi.mock("../../services/orderService", () => ({
  orderService: {
    downloadInvoice: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock("../../services/conversationService", () => ({
  conversationService: {
    start: vi.fn().mockResolvedValue({ _id: "c1" }),
  },
}));

vi.mock("../../hooks/useRealtime", () => ({
  useRealtime: () => ({ connected: true }),
}));

vi.mock("../messaging/MessageThread", () => ({
  default: () => <div data-testid="message-thread">Message Thread</div>,
}));

const mockData = {
  order: {
    _id: "o123",
    orderNumber: "GC-AB12CD",
    createdAt: "2026-11-20T10:00:00Z",
    status: "completed",
    price: 5000,
    packageTier: "standard",
    packageSnapshot: {
      title: "Custom Full Stack App",
      price: 5000,
      deliveryDays: 3,
      revisions: 2,
      features: ["Full source code"],
    },
    requirements: "Need a high speed responsive web app.",
    deliveries: [],
    attachments: [],
    statusHistory: [
      { status: "pending", at: "2026-11-20T10:00:00Z", note: "Order placed" },
      { status: "completed", at: "2026-11-23T15:00:00Z", note: "Approved" },
    ],
    freelancer: {
      _id: "f1",
      firstName: "Rohit",
      lastName: "Kumar",
      avatar: "https://example.com/avatar.jpg",
    },
    client: {
      _id: "c1",
      firstName: "Aarav",
      lastName: "Sharma",
      companyName: "TechCorp",
    },
  },
  payment: {
    status: "released",
  },
  permissions: {
    nextStatuses: [],
    revisionsLeft: 0,
    canReview: false,
  },
};

describe("OrderDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders order ID and the Download Invoice button", () => {
    render(
      <MemoryRouter>
        <OrderDetail data={mockData} role="client" onChanged={() => {}} />
      </MemoryRouter>
    );

    expect(screen.getByText(/ID: GC-AB12CD/i)).toBeInTheDocument();
    const downloadBtn = screen.getByRole("button", { name: /download invoice/i });
    expect(downloadBtn).toBeInTheDocument();
  });

  it("calls orderService.downloadInvoice when Download Invoice is clicked", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <OrderDetail data={mockData} role="client" onChanged={() => {}} />
      </MemoryRouter>
    );

    const downloadBtn = screen.getByRole("button", { name: /download invoice/i });
    await user.click(downloadBtn);

    expect(orderService.downloadInvoice).toHaveBeenCalledTimes(1);
    expect(orderService.downloadInvoice).toHaveBeenCalledWith("o123", "GC-AB12CD");
  });

  it("renders safely without crashing when statusHistory contains disputed or unknown status", () => {
    const disputedData = {
      ...mockData,
      order: {
        ...mockData.order,
        status: "disputed",
        statusHistory: [
          { status: "pending", at: "2026-11-20T10:00:00Z" },
          { status: "in_progress", at: "2026-11-21T10:00:00Z" },
          { status: "disputed", at: "2026-11-22T12:00:00Z", note: "Delivery incomplete" },
          { status: "unknown_custom_status", at: "2026-11-22T13:00:00Z" },
        ],
      },
    };

    render(
      <MemoryRouter>
        <OrderDetail data={disputedData} role="client" onChanged={() => {}} />
      </MemoryRouter>
    );

    expect(screen.getByText(/ID: GC-AB12CD/i)).toBeInTheDocument();
  });
});
