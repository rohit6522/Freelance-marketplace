import AppRoutes from "./routes/AppRoutes";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { useCurrency } from "./contexts/CurrencyContext";

export default function App() {
  useCurrency(); // Keep app synchronously re-rendering on currency / language change
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}