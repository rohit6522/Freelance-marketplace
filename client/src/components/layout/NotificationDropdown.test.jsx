import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import NotificationDropdown from "./NotificationDropdown";
import { notificationService } from "../../services/notificationService";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../../services/notificationService", () => ({
  notificationService: {
    list: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("../../hooks/useSocketEvent", () => ({
  useSocketEvent: vi.fn(),
}));

describe("NotificationDropdown", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders notification bell button with unread count badge", async () => {
    notificationService.list.mockResolvedValueOnce({
      notifications: [
        {
          _id: "notif-1",
          type: "order_created",
          title: "New Order #1234",
          message: "You have a new order",
          isRead: false,
          link: "/orders/1234",
          createdAt: new Date().toISOString(),
        },
      ],
      unreadCount: 1,
    });

    render(
      <MemoryRouter>
        <NotificationDropdown />
      </MemoryRouter>
    );

    const bellBtn = screen.getByRole("button", { name: /notifications/i });
    expect(bellBtn).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("1")).toBeInTheDocument();
    });
  });

  it("opens dropdown panel on click and displays notification items", async () => {
    const user = userEvent.setup();
    notificationService.list.mockResolvedValue({
      notifications: [
        {
          _id: "notif-1",
          type: "order_created",
          title: "New Order #1234",
          message: "You have a new order",
          isRead: false,
          link: "/orders/1234",
          createdAt: new Date().toISOString(),
        },
      ],
      unreadCount: 1,
    });

    render(
      <MemoryRouter>
        <NotificationDropdown />
      </MemoryRouter>
    );

    const bellBtn = screen.getByRole("button", { name: /notifications/i });
    await user.click(bellBtn);

    expect(screen.getByRole("dialog", { name: /notifications/i })).toHaveClass("ui-dropdown");
    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText("New Order #1234")).toBeInTheDocument();
    expect(screen.getByText("You have a new order")).toBeInTheDocument();
  });
});
