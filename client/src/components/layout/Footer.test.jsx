import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Footer from "./Footer";
import { CurrencyProvider } from "../../contexts/CurrencyContext";

vi.mock("../../hooks/useCategories", () => ({
  useCategories: () => [
    { _id: "c1", name: "Web Development", slug: "web-development" },
    { _id: "c2", name: "Graphics & Design", slug: "graphics-design" },
  ],
}));

vi.mock("../ui/InstallAppButton", () => ({
  default: () => <button data-testid="install-app-btn">Install App</button>,
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("Footer Component", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  const renderFooter = () =>
    render(
      <MemoryRouter>
        <CurrencyProvider>
          <Footer />
        </CurrencyProvider>
      </MemoryRouter>
    );

  it("renders brand, copyright, categories, and social media links", () => {
    renderFooter();

    expect(screen.getAllByText(/GigCraft/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/All rights reserved/i)).toBeInTheDocument();

    // Social Links
    expect(screen.getByLabelText("GigCraft on LinkedIn")).toHaveAttribute("href", "https://www.linkedin.com");
    expect(screen.getByLabelText("GigCraft on Instagram")).toHaveAttribute("href", "https://www.instagram.com");
    expect(screen.getByLabelText("GigCraft on X")).toHaveAttribute("href", "https://x.com");
    expect(screen.getByLabelText("GigCraft on GitHub")).toHaveAttribute(
      "href",
      "https://github.com/rohit6522/freelance-marketplace-react"
    );
  });

  it("renders language and currency triggers with initial values", () => {
    renderFooter();

    expect(screen.getByTitle("Change Language")).toHaveTextContent("English");
    expect(screen.getByTitle("Change Currency")).toHaveTextContent("₹");
    expect(screen.getByTitle("Change Currency")).toHaveTextContent("INR");
  });

  it("opens currency modal and switches currency when an option is clicked", async () => {
    const user = userEvent.setup();
    renderFooter();

    const currencyTrigger = screen.getByTitle("Change Currency");
    await user.click(currencyTrigger);

    // Modal opens
    expect(screen.getByRole("heading", { name: /Select Currency/i })).toBeInTheDocument();
    expect(screen.getByText("US Dollar")).toBeInTheDocument();

    // Click USD option
    const usdButton = screen.getByText("US Dollar").closest("button");
    await user.click(usdButton);

    // Modal closes and trigger reflects USD
    expect(screen.getByTitle("Change Currency")).toHaveTextContent("$");
    expect(screen.getByTitle("Change Currency")).toHaveTextContent("USD");
  });

  it("opens language modal and selects language option", async () => {
    const user = userEvent.setup();
    renderFooter();

    const langTrigger = screen.getByTitle("Change Language");
    await user.click(langTrigger);

    // Modal opens
    expect(screen.getByRole("heading", { name: /Select Language/i })).toBeInTheDocument();
    expect(screen.getByText("हिंदी")).toBeInTheDocument();

    // Click Hindi option
    const hindiButton = screen.getByText("हिंदी").closest("button");
    await user.click(hindiButton);

    expect(screen.getByTitle("Change Language")).toHaveTextContent("Hindi");
  });
});
