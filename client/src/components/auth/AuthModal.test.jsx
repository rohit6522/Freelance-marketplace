import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthModal from "./AuthModal";

const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockLoginWithGoogle = vi.fn();
const mockLoginWithGithub = vi.fn();
const mockCompleteGoogle = vi.fn();
const mockCompleteGithub = vi.fn();

vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    loginWithGoogle: mockLoginWithGoogle,
    loginWithGithub: mockLoginWithGithub,
    completeGoogleRegistration: mockCompleteGoogle,
    completeGithubRegistration: mockCompleteGithub,
  }),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("AuthModal", () => {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when isOpen is false", () => {
    render(<AuthModal isOpen={false} onClose={onClose} onSuccess={onSuccess} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders dual-panel popup with trust points and sign-in view when isOpen is true", () => {
    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);
    
    // Left panel trust elements
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Success starts here")).toBeInTheDocument();
    expect(screen.getByText("ESCROW PROTECTED")).toBeInTheDocument();
    expect(screen.getByText(/100% Escrow Protection/i)).toBeInTheDocument();

    // Right panel auth form
    expect(screen.getByText("Sign in to your account")).toBeInTheDocument();
    expect(screen.getByText("Continue with Google")).toBeInTheDocument();
    expect(screen.getByText("Continue with GitHub")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in & continue/i })).toBeInTheDocument();
  });

  it("switches smoothly between Sign In and Join modes", async () => {
    const user = userEvent.setup();
    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    // Click "Join here"
    const joinBtn = screen.getByRole("button", { name: /join here/i });
    await user.click(joinBtn);

    expect(screen.getByText("Join GigCraft")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. John/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. Doe/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create account & continue/i })).toBeInTheDocument();

    // Click "Sign in" to toggle back
    const signInBtn = screen.getByRole("button", { name: /sign in/i });
    await user.click(signInBtn);

    expect(screen.getByText("Sign in to your account")).toBeInTheDocument();
  });

  it("submits sign in form successfully and calls onSuccess and onClose", async () => {
    const user = userEvent.setup();
    const fakeUser = { _id: "u123", email: "client@test.com", role: "client" };
    mockLogin.mockResolvedValueOnce(fakeUser);

    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    await user.type(screen.getByPlaceholderText("name@domain.com"), "client@test.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "password123");
    await user.click(screen.getByRole("button", { name: /sign in & continue/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "client@test.com",
        password: "password123",
        remember: true,
      });
      expect(onSuccess).toHaveBeenCalledWith(fakeUser);
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("submits join form successfully and calls onSuccess and onClose", async () => {
    const user = userEvent.setup();
    const fakeUser = { _id: "u456", email: "newbuyer@test.com", role: "client" };
    mockRegister.mockResolvedValueOnce(fakeUser);

    render(
      <AuthModal
        isOpen={true}
        onClose={onClose}
        onSuccess={onSuccess}
        initialMode="join"
      />
    );

    expect(screen.getByText("Join GigCraft")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("e.g. John"), "Alice");
    await user.type(screen.getByPlaceholderText("e.g. Doe"), "Smith");
    await user.type(screen.getByPlaceholderText("name@domain.com"), "alice@test.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "securepassword");
    await user.click(screen.getByRole("button", { name: /create account & continue/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        firstName: "Alice",
        lastName: "Smith",
        email: "alice@test.com",
        password: "securepassword",
        role: "client",
        acceptTerms: true,
      });
      expect(onSuccess).toHaveBeenCalledWith(fakeUser);
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("displays server error message when login fails", async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(new Error("Invalid email or password"));

    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    await user.type(screen.getByPlaceholderText("name@domain.com"), "wrong@test.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in & continue/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes when close button is clicked", async () => {
    const user = userEvent.setup();
    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    const closeBtn = screen.getByRole("button", { name: /close dialog/i });
    await user.click(closeBtn);

    expect(onClose).toHaveBeenCalled();
  });

  it("closes on Escape key press", () => {
    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
