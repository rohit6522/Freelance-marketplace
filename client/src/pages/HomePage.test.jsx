import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import HomePage from "./HomePage";
import { gigService } from "../services/gigService";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../services/gigService", () => ({
  gigService: {
    list: vi.fn(),
    getSuggestions: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("../hooks/useCategories", () => ({
  useCategories: () => [
    { _id: "cat-1", name: "Web Development", slug: "web-development", description: "Build modern websites" },
    { _id: "cat-2", name: "Graphics & Design", slug: "graphics-design", description: "Design branding & logos" },
  ],
}));

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock("../hooks/useFavorites", () => ({
  useFavorites: () => ({
    isSaved: () => false,
    toggle: vi.fn(),
  }),
}));

describe("HomePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders hero section with headline and search input", () => {
    gigService.list.mockResolvedValueOnce({ gigs: [], pagination: {} });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Find Extraordinary Talent/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/What service are you looking for today/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /search/i })).toBeInTheDocument();
  });

  it("navigates to explore page with query when search form is submitted", async () => {
    const user = userEvent.setup();
    gigService.list.mockResolvedValueOnce({ gigs: [], pagination: {} });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    const input = screen.getByPlaceholderText(/What service are you looking for today/i);
    await user.type(input, "React");

    const submitBtn = screen.getByRole("button", { name: /search/i });
    await user.click(submitBtn);

    expect(mockNavigate).toHaveBeenCalledWith("/explore?q=React");
  });

  it("renders value proposition pillars and categories", async () => {
    gigService.list.mockResolvedValueOnce({ gigs: [], pagination: {} });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText("Simulated Escrow")).toBeInTheDocument();
    expect(screen.getByText("Instant PDF Invoices")).toBeInTheDocument();
    expect(screen.getByText("Real-Time Chat")).toBeInTheDocument();

    expect(screen.getByText("Web Development")).toBeInTheDocument();
    expect(screen.getByText("Graphics & Design")).toBeInTheDocument();
  });

  it("switches how it works tabs between clients and freelancers", async () => {
    const user = userEvent.setup();
    gigService.list.mockResolvedValueOnce({ gigs: [], pagination: {} });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText("Discover & Compare")).toBeInTheDocument();

    const freelancerTabBtn = screen.getByRole("button", { name: /for freelancers/i });
    await user.click(freelancerTabBtn);

    expect(screen.getByText("Publish Your Gigs")).toBeInTheDocument();
    expect(screen.getByText("Deliver Work Confidently")).toBeInTheDocument();
  });

  it("renders featured gigs when loaded from service", async () => {
    gigService.list.mockResolvedValueOnce({
      gigs: [
        {
          _id: "gig-1",
          title: "Build Responsive React Web App",
          thumbnail: "https://example.com/thumb.jpg",
          startingPrice: 1999,
          minDeliveryDays: 2,
          ratingAverage: 5,
          ratingCount: 12,
          seller: { _id: "user-1", firstName: "Ajju", lastName: "Kumar" },
          sellerLevel: "pro",
        },
      ],
      pagination: {},
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Build Responsive React Web App")).toBeInTheDocument();
      expect(screen.getByText("Ajju Kumar")).toBeInTheDocument();
    });
  });
});
