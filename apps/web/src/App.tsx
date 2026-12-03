import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/app-shell";
import { CalculatorPage } from "./pages/calculator-page";
import { ComparePage } from "./pages/compare-page";
import { ExplorePage } from "./pages/explore-page";
import { MethodologyPage } from "./pages/methodology-page";
import { NotFoundPage } from "./pages/not-found-page";

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ExplorePage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="methodology" element={<MethodologyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
