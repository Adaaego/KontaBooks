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

// Display the main business performance dashboard.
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

  const [dateRange, setDateRange] = useState(
    () => getDateRange("today")
  );

  function handleDateRangeChange(range) {
    setDateRange(range);
    onDateRangeChange?.(range);
  }

  // Define the dashboard metrics and their display properties.
  const statCards = [
    {
      id: "sales",
      title: "Total Sales",
      value: formatCurrency(metrics?.netSales),
      description: "Net sales after returns",
      icon: Wallet,
      variant: "primary",
    },
    ...(showProfit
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
      title: "Transactions",
      value: formatNumber(metrics?.transactionCount),
      description: "Recorded sales in selected period",
      icon: ReceiptText,
      variant: "default",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Dashboard heading and primary action */}
      <PageHeader
        title="Overview"
        description="Monitor your business performance, sales and outstanding balances."
        actions={
          <Button
            onClick={() => navigate("/dashboard/sell")}
          >
            <Plus className="size-4" />
            Record Sale
          </Button>
        }
      />

      {/* Reporting period */}
      <DateFilter
        value={dateRange}
        onChange={handleDateRangeChange}
      />

      {/* Key performance indicators */}
      <section
        aria-label="Key performance indicators"
        className={
          showProfit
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

      {/* Sales performance and outstanding balances */}
      <section
        aria-label="Business performance"
        className={
          showDebts
            ? "grid grid-cols-1 items-start gap-6 xl:grid-cols-3"
            : "grid grid-cols-1 gap-6"
        }
      >
        <SalesChart
          data={salesPerformance}
          loading={loading}
          showProfit={showProfit}
          description={
            showProfit
              ? "Track net sales and gross profit over time."
              : "Track net sales over time."
          }
          className={showDebts ? "xl:col-span-2" : ""}
        />

        {showDebts && (
          <DebtSummary
            customerDebt={debtSummary?.customerDebt}
            supplierDebt={debtSummary?.supplierDebt}
            customerCount={debtSummary?.customerCount}
            supplierCount={debtSummary?.supplierCount}
            loading={debtLoading}
          />
        )}
      </section>

      {/* Recent sales transactions */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>Recent Sales</CardTitle>

              <CardDescription>
                Latest transactions in the selected period.
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/dashboard/sales")}
            >
              View All Sales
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/dashboard/sell")}
              >
                <Plus className="size-4" />
                Record Sale
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}

export { OverviewTab };