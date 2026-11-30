import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import CheckoutModal from "./CheckoutModal";
import { orderService } from "../../services/orderService";
import { paymentService } from "../../services/paymentService";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({
    user: { firstName: "Aarav", lastName: "Sharma", email: "aarav@test.com" },
  }),
}));

vi.mock("../../services/orderService", () => ({
  orderService: {
    create: vi.fn(),
  },
}));

vi.mock("../../services/paymentService", () => ({
  paymentService: {
    getRazorpayConfig: vi.fn().mockResolvedValue({ configured: true, keyId: "rzp_test_123" }),
    createRazorpayOrder: vi.fn(),
  },
}));

vi.mock("../../utils/razorpay", () => ({
  loadRazorpayScript: vi.fn().mockResolvedValue(true),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockGig = {
  _id: "gig123",
  title: "Full Stack React & Node Web App",
  packages: {
    standard: {
      title: "Standard Web Package",
      price: 5000,
      deliveryDays: 5,
      revisions: 2,
      features: ["Responsive UI", "REST API"],
    },
  },
  addons: [
    { _id: "add1", title: "Super Fast 1-Day Delivery", price: 1500, deliveryDays: 1 },
  ],
};

describe("CheckoutModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders modal with package summary and escrow payment options", async () => {
    render(
      <MemoryRouter>
        <CheckoutModal open={true} onClose={vi.fn()} gig={mockGig} tier="standard" />
      </MemoryRouter>
    );

    expect(screen.getByText("Order summary & requirements")).toBeInTheDocument();
    expect(screen.getByText("Standard Web Package")).toBeInTheDocument();
    expect(screen.getByText("₹5,000")).toBeInTheDocument();

    // Verify payment options
    expect(screen.getByText("Razorpay Test Mode")).toBeInTheDocument();
    expect(screen.getByText("Instant Demo Escrow")).toBeInTheDocument();
  });

  it("places order via Instant Demo Escrow when selected", async () => {
    const user = userEvent.setup();
    orderService.create.mockResolvedValueOnce({
      order: { _id: "ord999", orderNumber: "GC-XYZ123" },
    });

    render(
      <MemoryRouter>
        <CheckoutModal open={true} onClose={vi.fn()} gig={mockGig} tier="standard" />
      </MemoryRouter>
    );

    // Switch payment method to Instant Demo Escrow
    const instantBtn = screen.getByRole("button", { name: /instant demo escrow/i });
    await user.click(instantBtn);

    // Enter requirements (minimum 20 characters)
    const textarea = screen.getByPlaceholderText(/share project goals/i);
    await user.type(textarea, "Here are my comprehensive project requirements for this gig.");

    // Click submit
    const submitBtn = screen.getByRole("button", { name: /place order \(₹5,000\)/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(orderService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          gigId: "gig123",
          tier: "standard",
          expectedPrice: 5000,
          paymentMethod: "simulated",
          requirements: "Here are my comprehensive project requirements for this gig.",
        }),
        expect.any(String)
      );
      expect(mockNavigate).toHaveBeenCalledWith("/orders?order=ord999");
    });
  });

  it("recalculates total price when an optional add-on is checked", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CheckoutModal open={true} onClose={vi.fn()} gig={mockGig} tier="standard" />
      </MemoryRouter>
    );

    expect(screen.getByText("₹5,000")).toBeInTheDocument();
    const addonCheckbox = screen.getByRole("checkbox");
    await user.click(addonCheckbox);

    // 5000 + 1500 = 6500
    expect(screen.getByText("₹6,500")).toBeInTheDocument();
  });
});
