import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import { DashboardLayout } from "./layouts/DashboardLayout";
import { PublicLayout } from "./layouts/PublicLayout";

import { TooltipProvider } from "./components/ui/Tooltip";
import { Toaster } from "./components/ui/Toast";

import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { NotFoundPage } from "./pages/NotFoundPage";

import { OverviewTab } from "./tabs/OverviewTab";
import { ProductsTab } from "./tabs/ProductsTab";
import { SellTab } from "./tabs/SellTab";
import { SalesTab } from "./tabs/SalesTab";
import { ReturnsTab } from "./tabs/ReturnsTab";
import { CustomerDebtsTab } from "./tabs/CustomerDebtsTab";
import { SupplierDebtsTab } from "./tabs/SupplierDebtsTab";
import { SettingsTab } from "./tabs/SettingsTab";

export default function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          {/* Public landing page */}
          <Route path="/" element={<LandingPage />} />

          {/* Authentication pages */}
          <Route element={<PublicLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Business workspace */}
          <Route
            path="/dashboard"
            element={<DashboardLayout />}
          >
            <Route index element={<OverviewTab />} />

            <Route path="sell" element={<SellTab />} />

            <Route path="sales" element={<SalesTab />} />

            <Route path="products" element={<ProductsTab />} />

            <Route path="returns" element={<ReturnsTab />} />

            <Route
              path="customer-debts"
              element={<CustomerDebtsTab />}
            />

            <Route
              path="supplier-debts"
              element={<SupplierDebtsTab />}
            />

            <Route
              path="settings"
              element={<SettingsTab />}
            />
          </Route>

          {/* Handle unknown routes */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>

        <Toaster />
      </BrowserRouter>
    </TooltipProvider>
  );
}