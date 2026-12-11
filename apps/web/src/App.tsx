import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/app-shell";
import { LanguageProvider } from "./lib/i18n";
import { AccountPage } from "./pages/account-page";
import { CalculatorPage } from "./pages/calculator-page";
import { CityPage } from "./pages/city-page";
import { ComparePage } from "./pages/compare-page";
import { ExplorePage } from "./pages/explore-page";
import { ForgotPasswordPage } from "./pages/forgot-password-page";
import { LoginPage } from "./pages/login-page";
import { MethodologyPage } from "./pages/methodology-page";
import { NotFoundPage } from "./pages/not-found-page";
import { RegisterPage } from "./pages/register-page";
import { ResetPasswordPage } from "./pages/reset-password-page";
import { VerifyEmailPage } from "./pages/verify-email-page";

export function App() {
  return (
    <LanguageProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<ExplorePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="city/:slug" element={<CityPage />} />
          <Route path="calculator" element={<CalculatorPage />} />
          <Route path="methodology" element={<MethodologyPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </LanguageProvider>
  );
}

export default App;
