import { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CURRENCY_CONFIG } from "../utils/format";

export const SUPPORTED_CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", flag: "🇮🇳" },
  { code: "USD", symbol: "$", name: "US Dollar", flag: "🇺🇸" },
  { code: "EUR", symbol: "€", name: "Euro", flag: "🇪🇺" },
  { code: "GBP", symbol: "£", name: "British Pound", flag: "🇬🇧" },
  { code: "AED", symbol: "AED", name: "UAE Dirham", flag: "🇦🇪" },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar", flag: "🇨🇦" },
  { code: "AUD", symbol: "AU$", name: "Australian Dollar", flag: "🇦🇺" },
];

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", localName: "English (India)", flag: "🌐" },
  { code: "hi", name: "Hindi", localName: "हिंदी", flag: "🇮🇳" },
  { code: "hinglish", name: "Hinglish", localName: "Hinglish", flag: "💬" },
];

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState(() => {
    try {
      return localStorage.getItem("gigcraft-currency") || "INR";
    } catch {
      return "INR";
    }
  });

  const [language, setLanguageState] = useState(() => {
    try {
      return localStorage.getItem("gigcraft-language") || "en";
    } catch {
      return "en";
    }
  });

  const setCurrency = (code) => {
    if (!CURRENCY_CONFIG[code]) return;
    try {
      localStorage.setItem("gigcraft-currency", code);
    } catch {}
    setCurrencyState(code);
    window.dispatchEvent(new CustomEvent("gigcraft:currency", { detail: code }));
    const found = SUPPORTED_CURRENCIES.find((c) => c.code === code);
    toast.success(`Currency set to ${found?.symbol} ${code} (${found?.name})`);
  };

  const setLanguage = (langCode) => {
    try {
      localStorage.setItem("gigcraft-language", langCode);
    } catch {}
    setLanguageState(langCode);
    const found = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
    toast.success(`Language set to ${found?.localName || langCode}`);
  };

  useEffect(() => {
    const onCurrencyChange = (e) => {
      if (e.detail && e.detail !== currency) {
        setCurrencyState(e.detail);
      }
    };
    window.addEventListener("gigcraft:currency", onCurrencyChange);
    return () => window.removeEventListener("gigcraft:currency", onCurrencyChange);
  }, [currency]);

  const activeCurrency = SUPPORTED_CURRENCIES.find((c) => c.code === currency) || SUPPORTED_CURRENCIES[0];
  const activeLanguage = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        activeCurrency,
        setCurrency,
        supportedCurrencies: SUPPORTED_CURRENCIES,
        language,
        activeLanguage,
        setLanguage,
        supportedLanguages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "INR",
      activeCurrency: SUPPORTED_CURRENCIES[0],
      setCurrency: () => {},
      supportedCurrencies: SUPPORTED_CURRENCIES,
      language: "en",
      activeLanguage: SUPPORTED_LANGUAGES[0],
      setLanguage: () => {},
      supportedLanguages: SUPPORTED_LANGUAGES,
    };
  }
  return ctx;
}
