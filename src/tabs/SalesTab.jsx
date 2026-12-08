import { useMemo, useState } from "react";
import {
  Banknote,
  ReceiptText,
  ShoppingBag,
  Wallet,
} from "lucide-react";

import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SearchBar } from "../components/common/SearchBar";
import {
  DateFilter,
  getDateRange,
} from "../components/common/DateFilter";

import { SalesTable } from "../components/sales/SalesTable";
import { ReceiptDialog } from "../components/sales/ReceiptDialog";

import { Button } from "../components/ui/Button";
import { Select } from "../components/ui/Select";
import { StatCardSkeleton } from "../components/ui/Skeleton";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

const paymentFilters = [
  { value: "all", label: "All payment methods" },
  { value: "cash", label: "Cash" },
  { value: "momo", label: "Mobile Money" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit" },
  { value: "mixed", label: "Mixed payment" },
];

const statusFilters = [
  { value: "all", label: "All statuses" },
  { value: "completed", label: "Completed" },
  { value: "partially_returned", label: "Partially returned" },
  { value: "returned", label: "Returned" },
];

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

const numberFormatter = new Intl.NumberFormat("en-GH");

function formatCurrency(value) {
  return value == null || !Number.isFinite(Number(value))
    ? "—"
    : currencyFormatter.format(Number(value));
}

function formatNumber(value) {
  return value == null
    ? "—"
    : numberFormatter.format(value);
}

// Support JavaScript dates and Firestore timestamps.
function getSaleDate(value) {
  if (value == null) return null;

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

// Convert transaction dates to local calendar dates.
function getLocalDate(value) {
  const date = getSaleDate(value);

  if (!date) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function toPesewas(value) {
  return Math.round(Number(value) * 100);
}

function isValidAmount(value) {
  return (
    value != null &&
    value !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number.isSafeInteger(toPesewas(value))
  );
}

// Calculate net sales after approved returns.
function getNetSaleAmount(sale) {
  if (!isValidAmount(sale.total)) return null;

  if (sale.status === "returned") {
    return 0;
  }

  if (
    sale.status === "partially_returned" &&
    !isValidAmount(sale.returnedAmount)
  ) {
    return null;
  }

  const returnedAmount = sale.returnedAmount ?? 0;

  if (!isValidAmount(returnedAmount)) return null;

  const netAmount =
    toPesewas(sale.total) -
    toPesewas(returnedAmount);

  return netAmount >= 0 ? netAmount : null;
}

// Manage transaction history, sales statistics and receipts.
function SalesTab({
  sales,
  business,
  minimumReceiptValue = 0,
  loading = false,
  showCashier = true,
  onDateRangeChange,
  onGetSaleDetails,
}) {
  const [dateRange, setDateRange] = useState(
    () => getDateRange("today")
  );

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedSale, setSelectedSale] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState("");

  const saleList = useMemo(
    () => sales ?? [],
    [sales]
  );

  const hasSalesData = Array.isArray(sales);

  // Restrict transactions to the selected date range.
  const datedSales = useMemo(() => {
    return saleList.filter((sale) => {
      const date = getLocalDate(sale.createdAt);

      return (
        date &&
        date >= dateRange.startDate &&
        date <= dateRange.endDate
      );
    });
  }, [saleList, dateRange]);

  // Calculate statistics independently of search and table filters.
  const metrics = useMemo(() => {
    if (!hasSalesData) return null;

    let netSales = 0;
    let creditSales = 0;
    let validNetSales = true;
    let validCreditSales = true;

    datedSales.forEach((sale) => {
      const netAmount = getNetSaleAmount(sale);

      if (netAmount == null) {
        validNetSales = false;

        if (sale.paymentMethod === "credit") {
          validCreditSales = false;
        }

        return;
      }

      netSales += netAmount;

      if (sale.paymentMethod === "credit") {
        creditSales += netAmount;
      }
    });

    const transactionCount = datedSales.length;

    return {
      netSales: validNetSales
        ? netSales / 100
        : null,

      transactionCount,

      averageSale: validNetSales
        ? transactionCount > 0
          ? netSales / 100 / transactionCount
          : 0
        : null,

      creditSales: validCreditSales
        ? creditSales / 100
        : null,
    };
  }, [datedSales, hasSalesData]);

  // Apply transaction search and filters.
  const filteredSales = useMemo(() => {
    const query = search.trim().toLowerCase();

    return datedSales
      .filter((sale) => {
        const matchesSearch =
          !query ||
          [
            sale.saleNumber,
            sale.id,
            sale.customerName,
            showCashier ? sale.cashierName : "",
          ].some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(query)
          );

        const matchesPayment =
          paymentFilter === "all" ||
          sale.paymentMethod === paymentFilter;

        const matchesStatus =
          statusFilter === "all" ||
          sale.status === statusFilter;

        return (
          matchesSearch &&
          matchesPayment &&
          matchesStatus
        );
      })
      .sort(
        (a, b) =>
          (getSaleDate(b.createdAt)?.getTime() ?? 0) -
          (getSaleDate(a.createdAt)?.getTime() ?? 0)
      );
  }, [
    datedSales,
    search,
    paymentFilter,
    statusFilter,
    showCashier,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    paymentFilter !== "all" ||
    statusFilter !== "all";

  function handleDateChange(nextRange) {
    setDateRange(nextRange);
    onDateRangeChange?.(nextRange);
  }

  function resetFilters() {
    setSearch("");
    setPaymentFilter("all");
    setStatusFilter("all");
  }

  // Retrieve complete transaction details when necessary.
  async function handleViewSale(sale) {
    if (!sale || receiptLoading) return;

    setReceiptError("");

    if (Array.isArray(sale.items) && sale.items.length > 0) {
      setSelectedSale(sale);
      setReceiptOpen(true);
      return;
    }

    if (!onGetSaleDetails) {
      setSelectedSale(sale);
      setReceiptOpen(true);
      return;
    }

    setReceiptLoading(true);

    try {
      const details = await onGetSaleDetails(sale.id);

      if (!details?.id || details.id !== sale.id) {
        throw new Error("Transaction details could not be found.");
      }

      setSelectedSale({
        ...sale,
        ...details,
      });

      setReceiptOpen(true);
    } catch (error) {
      setReceiptError(
        error?.message ||
          "Unable to retrieve the transaction details."
      );
    } finally {
      setReceiptLoading(false);
    }
  }

  const statCards = [
    {
      id: "net-sales",
      title: "Net Sales",
      value: formatCurrency(metrics?.netSales),
      description: "Sales after approved returns",
      icon: Banknote,
      variant: "primary",
    },
    {
      id: "transactions",
      title: "Transactions",
      value: formatNumber(metrics?.transactionCount),
      description: "Sales recorded in this period",
      icon: ReceiptText,
      variant: "info",
    },
    {
      id: "average-sale",
      title: "Average Sale",
      value: formatCurrency(metrics?.averageSale),
      description: "Average net value per transaction",
      icon: ShoppingBag,
      variant: "success",
    },
    {
      id: "credit-sales",
      title: "Credit Sales",
      value: formatCurrency(metrics?.creditSales),
      description: "Net sales made on credit",
      icon: Wallet,
      variant: "warning",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading and reporting period */}
      <PageHeader
        title="Sales & Receipts"
        description="Track transactions, review sales performance and access receipts."
        actions={
          <DateFilter
            value={dateRange}
            onChange={handleDateChange}
            disabled={loading}
          />
        }
      />

      {/* Sales statistics */}
      <section
        aria-label="Sales statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statCards.map(({ id, ...stat }) =>
          loading ? (
            <StatCardSkeleton key={id} />
          ) : (
            <StatCard key={id} {...stat} />
          )
        )}
      </section>

      {/* Transaction history */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>

          <CardDescription>
            Review recorded sales and their payment details.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Search and filtering controls */}
          <div className="flex flex-wrap items-center gap-3">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search transactions..."
              ariaLabel="Search sales transactions"
              disabled={loading}
            />

            <Select
              value={paymentFilter}
              options={paymentFilters}
              aria-label="Filter by payment method"
              containerClassName="w-full sm:w-48"
              disabled={loading}
              onChange={(event) =>
                setPaymentFilter(event.target.value)
              }
            />

            <Select
              value={statusFilter}
              options={statusFilters}
              aria-label="Filter by transaction status"
              containerClassName="w-full sm:w-44"
              disabled={loading}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            />

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
              >
                Clear Filters
              </Button>
            )}
          </div>

          {!loading && hasSalesData && (
            <p className="text-xs text-muted-foreground">
              Showing {filteredSales.length} of{" "}
              {datedSales.length} transactions
            </p>
          )}

          {receiptLoading && (
            <div
              role="status"
              className="animate-fade-in rounded-control bg-info-light p-3 text-sm text-info"
            >
              Retrieving transaction details...
            </div>
          )}

          {receiptError && (
            <div
              role="alert"
              className="rounded-control bg-destructive-light p-3 text-sm text-destructive"
            >
              {receiptError}
            </div>
          )}

          {/* Reuse the shared sales table */}
          <SalesTable
            sales={filteredSales}
            loading={loading}
            showCashier={showCashier}
            onViewSale={
              receiptLoading ? undefined : handleViewSale
            }
            emptyAction={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={resetFilters}
                >
                  Clear Filters
                </Button>
              ) : null
            }
          />
        </CardContent>
      </Card>

      {/* Transaction receipt */}
      <ReceiptDialog
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        sale={selectedSale}
        business={business}
        minimumReceiptValue={minimumReceiptValue}
      />
    </div>
  );
}

export { SalesTab };