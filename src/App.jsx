import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { DashboardLayout } from "./layouts/DashboardLayout";
import { TooltipProvider } from "./components/ui/Tooltip";
import { Toaster } from "./components/ui/Toast";

import { LandingPage } from "./pages/LandingPage";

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
          <Route path="/" element={<LandingPage />} />

          {/* Temporary routes until authentication is implemented */}
          <Route
            path="/login"
            element={<Navigate to="/dashboard" replace />}
          />

          <Route
            path="/register"
            element={<Navigate to="/dashboard" replace />}
          />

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

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>

        <Toaster />
      </BrowserRouter>
    </TooltipProvider>
  );
}