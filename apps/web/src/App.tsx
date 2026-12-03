import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/app-shell";
import { AccountPage } from "./pages/account-page";
import { CalculatorPage } from "./pages/calculator-page";
import { ComparePage } from "./pages/compare-page";
import { ExplorePage } from "./pages/explore-page";
import { MethodologyPage } from "./pages/methodology-page";
import { NotFoundPage } from "./pages/not-found-page";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ExplorePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="methodology" element={<MethodologyPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
