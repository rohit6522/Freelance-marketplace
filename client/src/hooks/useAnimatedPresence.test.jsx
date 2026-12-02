import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { useAnimatedPresence } from "./useAnimatedPresence";

function TestBox({ isOpen, getAnimationsMock }) {
  const { mounted, closing, ref } = useAnimatedPresence(isOpen, 150);

  if (!mounted) return null;

  return (
    <div
      ref={(node) => {
        ref.current = node;
        if (node && getAnimationsMock) {
          node.getAnimations = getAnimationsMock;
        }
      }}
      data-testid="animated-box"
      data-closing={closing ? "true" : undefined}
    >
      Content
    </div>
  );
}

describe("useAnimatedPresence", () => {
  it("stays unmounted when initially closed and mounts immediately when opened", () => {
    const { rerender } = render(<TestBox isOpen={false} />);
    expect(screen.queryByTestId("animated-box")).not.toBeInTheDocument();

    rerender(<TestBox isOpen={true} />);
    const el = screen.getByTestId("animated-box");
    expect(el).toBeInTheDocument();
    expect(el).not.toHaveAttribute("data-closing");
  });

  it("unmounts immediately when closed and no CSS animations are active", () => {
    const { rerender } = render(<TestBox isOpen={true} getAnimationsMock={() => []} />);
    expect(screen.getByTestId("animated-box")).toBeInTheDocument();

    rerender(<TestBox isOpen={false} getAnimationsMock={() => []} />);
    expect(screen.queryByTestId("animated-box")).not.toBeInTheDocument();
  });

  it("keeps element mounted with data-closing until CSS exit animation finishes", async () => {
    let resolveFinish;
    const finishPromise = new Promise((r) => {
      resolveFinish = r;
    });
    const mockGetAnimations = vi.fn(() => [{ finished: finishPromise }]);

    const { rerender } = render(<TestBox isOpen={true} getAnimationsMock={mockGetAnimations} />);
    expect(screen.getByTestId("animated-box")).toBeInTheDocument();

    rerender(<TestBox isOpen={false} getAnimationsMock={mockGetAnimations} />);
    const el = screen.getByTestId("animated-box");
    expect(el).toHaveAttribute("data-closing", "true");

    resolveFinish();
    await waitFor(() => {
      expect(screen.queryByTestId("animated-box")).not.toBeInTheDocument();
    });
  });
});
