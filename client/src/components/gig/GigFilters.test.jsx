import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GigFilters from "./GigFilters";
import { CurrencyProvider } from "../../contexts/CurrencyContext";

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockCategories = [
  { _id: "cat-1", name: "Web Development", slug: "web-development", gigCount: 12 },
  { _id: "cat-2", name: "Graphics & Design", slug: "graphics-design", gigCount: 8 },
];

const mockPopularTags = [
  { tag: "react", count: 10 },
  { tag: "node", count: 7 },
];

describe("GigFilters Component - Collapsible Hide / Unhide Features", () => {
  const onApply = vi.fn();
  const onReset = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderComponent = (props = {}) => {
    const defaultApplied = {
      category: "",
      tags: "",
      maxDelivery: "",
      minPrice: "",
      maxPrice: "",
      levels: "",
      minRating: "",
      minExperience: "",
    };

    return render(
      <CurrencyProvider>
        <GigFilters
          categories={mockCategories}
          applied={props.applied || defaultApplied}
          activeCount={props.activeCount || 0}
          popularTags={mockPopularTags}
          onApply={onApply}
          onReset={onReset}
          {...props}
        />
      </CurrencyProvider>
    );
  };

  it("renders filter header with active count and section titles", () => {
    renderComponent({ activeCount: 2 });

    expect(screen.getByRole("heading", { name: /filters/i })).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText(/Service Type/i)).toBeInTheDocument();
    expect(screen.getByText(/Delivery Time/i)).toBeInTheDocument();
    expect(screen.getByText(/Budget/i)).toBeInTheDocument();
    expect(screen.getByText(/Review Score/i)).toBeInTheDocument();
  });

  it("has Service Type open and Delivery Time collapsed by default", () => {
    renderComponent();

    // Service Type is open, so its radio options should be visible
    expect(screen.getByText("Web Development")).toBeInTheDocument();

    // Delivery Time is collapsed by default, so "Up to 24 hours (Rush)" is not initially visible
    expect(screen.queryByText("Up to 24 hours (Rush)")).not.toBeInTheDocument();
  });

  it("unhides (expands) a collapsed section when its header is clicked", async () => {
    const user = userEvent.setup();
    renderComponent();

    // Initially collapsed
    expect(screen.queryByText("Up to 24 hours (Rush)")).not.toBeInTheDocument();

    // Click Delivery Time header to unhide
    const deliveryHeader = screen.getByRole("button", { name: /Delivery Time/i });
    await user.click(deliveryHeader);

    // Now unhidden
    expect(screen.getByText("Up to 24 hours (Rush)")).toBeInTheDocument();

    // Click again to hide
    await user.click(deliveryHeader);
    expect(screen.queryByText("Up to 24 hours (Rush)")).not.toBeInTheDocument();
  });

  it("toggles all sections via Hide All / Unhide All button", async () => {
    const user = userEvent.setup();
    renderComponent();

    // Click "Hide All"
    const toggleAllBtn = screen.getByTitle(/Collapse all sections|Expand all sections/i);
    await user.click(toggleAllBtn);

    // Now even Service Type should be hidden
    expect(screen.queryByText("Web Development")).not.toBeInTheDocument();

    // Click "Unhide All"
    await user.click(toggleAllBtn);

    // Now all sections are unhidden
    expect(screen.getByText("Web Development")).toBeInTheDocument();
    expect(screen.getByText("Up to 24 hours (Rush)")).toBeInTheDocument();
  });

  it("displays active badges on collapsed sections when filter is applied", () => {
    renderComponent({
      applied: {
        category: "web-development",
        tags: "react,node",
        maxDelivery: "3",
        minPrice: "1000",
        maxPrice: "5000",
        levels: "pro,top_rated",
        minRating: "4.5",
        minExperience: "5",
      },
      activeCount: 6,
    });

    expect(screen.getAllByText("Web Development").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("2 active")).toBeInTheDocument();
    expect(screen.getByText("≤ 3d")).toBeInTheDocument();
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    expect(screen.getByText("4.5★+")).toBeInTheDocument();
    expect(screen.getByText("5y+")).toBeInTheDocument();
  });

  it("calls onApply on submit and onReset on reset button click", async () => {
    const user = userEvent.setup();
    renderComponent();

    const applyBtn = screen.getByRole("button", { name: /Apply Filter State/i });
    await user.click(applyBtn);
    expect(onApply).toHaveBeenCalled();

    const resetBtn = screen.getByRole("button", { name: /Reset Parameters/i });
    await user.click(resetBtn);
    expect(onReset).toHaveBeenCalled();
  });
});
