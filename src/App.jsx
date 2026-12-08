import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { DashboardLayout } from "./layouts/DashboardLayout";
import { TooltipProvider } from "./components/ui/Tooltip";
import { Toaster } from "./components/ui/Toast";

import { navigationItems } from "./config/navigation";

import { OverviewTab } from "./tabs/OverviewTab";
import { ProductsTab } from "./tabs/ProductsTab";
import { SellTab } from "./tabs/SellTab";
import { SalesTab } from "./tabs/SalesTab";
import { ReturnsTab } from "./tabs/ReturnsTab";
import { CustomerDebtsTab } from "./tabs/CustomerDebtsTab";
import { SupplierDebtsTab } from "./tabs/SupplierDebtsTab";

const implementedPages = {
  overview: OverviewTab,
  products: ProductsTab,
  sell: SellTab,
  sales: SalesTab,
  returns: ReturnsTab,
  "customer-debts": CustomerDebtsTab,
  "supplier-debts": SupplierDebtsTab,
};

// Temporary placeholder for modules under development.
function PagePlaceholder({ title }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {title}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          This module is under development.
        </p>
      </div>

      <div className="flex min-h-64 items-center justify-center rounded-card border border-dashed border-border bg-surface p-8">
        <p className="text-sm text-muted-foreground">
          Content coming soon.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={<Navigate to="/dashboard" replace />}
          />

          <Route
            path="/dashboard"
            element={<DashboardLayout />}
          >
            <Route index element={<OverviewTab />} />

            {navigationItems
              .filter((item) => item.id !== "overview")
              .map((item) => {
                const Page = implementedPages[item.id];

                return (
                  <Route
                    key={item.id}
                    path={item.path.replace("/dashboard/", "")}
                    element={
                      Page ? (
                        <Page />
                      ) : (
                        <PagePlaceholder title={item.label} />
                      )
                    }
                  />
                );
              })}
          </Route>

          <Route
            path="*"
            element={<Navigate to="/dashboard" replace />}
          />
        </Routes>

        <Toaster />
      </BrowserRouter>
    </TooltipProvider>
  );
}