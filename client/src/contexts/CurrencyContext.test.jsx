import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CurrencyProvider, useCurrency } from "./CurrencyContext";
import { formatCurrency, money } from "../utils/format";

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

function TestConsumer() {
  const { currency, activeCurrency, setCurrency, language, activeLanguage, setLanguage, supportedCurrencies } = useCurrency();
  return (
    <div>
      <div data-testid="current-currency">{currency}</div>
      <div data-testid="active-symbol">{activeCurrency.symbol}</div>
      <div data-testid="formatted-inr">{money(10000)}</div>
      <div data-testid="current-language">{language}</div>
      <div data-testid="active-lang-name">{activeLanguage.name}</div>
      <button onClick={() => setCurrency("USD")}>Switch to USD</button>
      <button onClick={() => setCurrency("EUR")}>Switch to EUR</button>
      <button onClick={() => setCurrency("INR")}>Switch to INR</button>
      <button onClick={() => setLanguage("hi")}>Switch to Hindi</button>
      <ul>
        {supportedCurrencies.map((c) => (
          <li key={c.code}>{c.code}</li>
        ))}
      </ul>
    </div>
  );
}

describe("CurrencyContext & Currency Switching", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("defaults to INR currency and en language", () => {
    render(
      <CurrencyProvider>
        <TestConsumer />
      </CurrencyProvider>
    );

    expect(screen.getByTestId("current-currency").textContent).toBe("INR");
    expect(screen.getByTestId("active-symbol").textContent).toBe("₹");
    expect(screen.getByTestId("formatted-inr").textContent).toBe("₹10,000");
    expect(screen.getByTestId("current-language").textContent).toBe("en");
  });

  it("switches currency to USD and dynamically formats money with $ symbol", async () => {
    const user = userEvent.setup();
    render(
      <CurrencyProvider>
        <TestConsumer />
      </CurrencyProvider>
    );

    await user.click(screen.getByText("Switch to USD"));

    expect(screen.getByTestId("current-currency").textContent).toBe("USD");
    expect(screen.getByTestId("active-symbol").textContent).toBe("$");
    expect(localStorage.getItem("gigcraft-currency")).toBe("USD");
    // 10000 * 0.0118 = 118
    expect(screen.getByTestId("formatted-inr").textContent).toBe("$118");
  });

  it("switches currency to EUR with € symbol", async () => {
    const user = userEvent.setup();
    render(
      <CurrencyProvider>
        <TestConsumer />
      </CurrencyProvider>
    );

    await user.click(screen.getByText("Switch to EUR"));

    expect(screen.getByTestId("current-currency").textContent).toBe("EUR");
    expect(screen.getByTestId("active-symbol").textContent).toBe("€");
    expect(localStorage.getItem("gigcraft-currency")).toBe("EUR");
    // 10000 * 0.0109 = 109
    expect(screen.getByTestId("formatted-inr").textContent).toBe("€109");
  });

  it("switches language and persists in localStorage", async () => {
    const user = userEvent.setup();
    render(
      <CurrencyProvider>
        <TestConsumer />
      </CurrencyProvider>
    );

    await user.click(screen.getByText("Switch to Hindi"));

    expect(screen.getByTestId("current-language").textContent).toBe("hi");
    expect(screen.getByTestId("active-lang-name").textContent).toBe("Hindi");
    expect(localStorage.getItem("gigcraft-language")).toBe("hi");
  });
});
