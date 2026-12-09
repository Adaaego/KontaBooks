import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet,
  TrendingUp,
  Percent,
  ReceiptText,
  Plus,
  ArrowRight,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { PERMISSIONS } from "../config/permissions";

import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import {
  DateFilter,
  getDateRange,
} from "../components/common/DateFilter";

import { SalesChart } from "../components/dashboard/SalesChart";
import { DebtSummary } from "../components/dashboard/DebtSummary";
import { SalesTable } from "../components/sales/SalesTable";

import { Button } from "../components/ui/Button";
import { StatCardSkeleton } from "../components/ui/Skeleton";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  minimumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-GH");

function formatCurrency(value) {
  return value == null
    ? "—"
    : currencyFormatter.format(value);
}

function formatNumber(value) {
  return value == null
    ? "—"
    : numberFormatter.format(value);
}

function formatPercentage(value) {
  return value == null
    ? "—"
    : `${Number(value).toFixed(1)}%`;
}

// Display dashboard information permitted by the user's role.
function OverviewTab({
  metrics,
  salesPerformance = [],
  recentSales = [],
  debtSummary,
  loading = false,
  debtLoading = false,
  showProfit = true,
  showDebts = true,
  onDateRangeChange,
}) {
  const navigate = useNavigate();

  const {
    hasPermission,
    hasAnyPermission,
  } = useAuth();

  const [dateRange, setDateRange] = useState(
    () => getDateRange("today")
  );

  // Resolve dashboard permissions from the active workspace.
  const canViewDashboard = hasPermission(
    PERMISSIONS.VIEW_DASHBOARD
  );

  const canViewAllSales = hasPermission(
    PERMISSIONS.VIEW_ALL_SALES
  );

  const canViewSales = hasAnyPermission([
    PERMISSIONS.VIEW_OWN_SALES,
    PERMISSIONS.VIEW_ALL_SALES,
  ]);

  const canRecordSales = hasPermission(
    PERMISSIONS.RECORD_SALES
  );

  const canViewProfit =
    showProfit &&
    hasPermission(PERMISSIONS.VIEW_PROFIT);

  const canViewCustomerDebts =
    showDebts &&
    hasPermission(PERMISSIONS.VIEW_CUSTOMER_DEBTS);

  const canViewSupplierDebts =
    showDebts &&
    hasPermission(PERMISSIONS.VIEW_SUPPLIER_DEBTS);

  const canViewDebts =
    canViewCustomerDebts || canViewSupplierDebts;

  function handleDateRangeChange(range) {
    setDateRange(range);
    onDateRangeChange?.(range);
  }

  // The dashboard service must supply sales data scoped
  // to the authenticated user's permitted reporting scope.
  const statCards = [
    {
      id: "sales",
      title: canViewAllSales ? "Total Sales" : "My Sales",
      value: formatCurrency(metrics?.netSales),
      description: canViewAllSales
        ? "Net sales after returns"
        : "Your net sales after returns",
      icon: Wallet,
      variant: "primary",
    },
    ...(canViewProfit
      ? [
          {
            id: "profit",
            title: "Gross Profit",
            value: formatCurrency(metrics?.grossProfit),
            description: "Net sales less cost of goods sold",
            icon: TrendingUp,
            variant: "success",
          },
          {
            id: "margin",
            title: "Profit Margin",
            value: formatPercentage(metrics?.profitMargin),
            description: "Gross profit as a percentage of sales",
            icon: Percent,
            variant: "info",
          },
        ]
      : []),
    {
      id: "transactions",
      title: canViewAllSales
        ? "Transactions"
        : "My Transactions",
      value: formatNumber(metrics?.transactionCount),
      description: canViewAllSales
        ? "Recorded sales in selected period"
        : "Your recorded sales in selected period",
      icon: ReceiptText,
      variant: "default",
    },
  ];

  // Exclude profit values from chart data when unauthorized.
  const chartData = canViewProfit
    ? salesPerformance
    : salesPerformance.map(({ label, sales }) => ({
        label,
        sales,
      }));

  const dashboardDescription = !canViewAllSales
    ? "Monitor your sales and transaction performance."
    : canViewDebts
      ? "Monitor business performance, sales and outstanding balances."
      : "Monitor business performance and sales.";

  if (!canViewDashboard) return null;

  return (
    <div className="space-y-6">
      {/* Dashboard heading and primary action */}
      <PageHeader
        title="Overview"
        description={dashboardDescription}
        actions={
          canRecordSales ? (
            <Button
              onClick={() => navigate("/dashboard/sell")}
            >
              <Plus className="size-4" />
              Record Sale
            </Button>
          ) : undefined
        }
      />

      {/* Reporting period */}
      <DateFilter
        value={dateRange}
        onChange={handleDateRangeChange}
      />

      {/* Key performance indicators */}
      {canViewSales && (
        <section
          aria-label="Key performance indicators"
          className={
            canViewProfit
              ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              : "grid grid-cols-1 gap-4 sm:grid-cols-2"
          }
        >
          {statCards.map(({ id, ...stat }) =>
            loading ? (
              <StatCardSkeleton key={id} />
            ) : (
              <StatCard key={id} {...stat} />
            )
          )}
        </section>
      )}

      {/* Sales performance and permitted outstanding balances */}
      {(canViewSales || canViewDebts) && (
        <section
          aria-label="Performance summary"
          className={
            canViewSales && canViewDebts
              ? "grid grid-cols-1 items-start gap-6 xl:grid-cols-3"
              : "grid grid-cols-1 gap-6"
          }
        >
          {canViewSales && (
            <SalesChart
              data={chartData}
              loading={loading}
              showProfit={canViewProfit}
              description={
                canViewProfit
                  ? "Track net sales and gross profit over time."
                  : canViewAllSales
                    ? "Track net sales over time."
                    : "Track your net sales over time."
              }
              className={
                canViewDebts ? "xl:col-span-2" : ""
              }
            />
          )}

          {canViewDebts && (
            <DebtSummary
              customerDebt={
                canViewCustomerDebts
                  ? debtSummary?.customerDebt
                  : undefined
              }
              supplierDebt={
                canViewSupplierDebts
                  ? debtSummary?.supplierDebt
                  : undefined
              }
              customerCount={
                canViewCustomerDebts
                  ? debtSummary?.customerCount
                  : undefined
              }
              supplierCount={
                canViewSupplierDebts
                  ? debtSummary?.supplierCount
                  : undefined
              }
              showCustomerDebts={canViewCustomerDebts}
              showSupplierDebts={canViewSupplierDebts}
              loading={debtLoading}
            />
          )}
        </section>
      )}

      {/* Recent sales within the permitted reporting scope */}
      {canViewSales && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>
                  {canViewAllSales
                    ? "Recent Sales"
                    : "My Recent Sales"}
                </CardTitle>

                <CardDescription>
                  {canViewAllSales
                    ? "Latest transactions in the selected period."
                    : "Your latest transactions in the selected period."}
                </CardDescription>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/dashboard/sales")}
              >
                {canViewAllSales
                  ? "View All Sales"
                  : "View My Sales"}

                <ArrowRight className="size-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <SalesTable
              sales={recentSales.slice(0, 5)}
              loading={loading}
              compact
              emptyAction={
                canRecordSales ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/dashboard/sell")}
                  >
                    <Plus className="size-4" />
                    Record Sale
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export { OverviewTab };