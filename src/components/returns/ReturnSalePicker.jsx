import { useMemo, useState } from "react";
import {
  ReceiptText,
  ArrowRight,
  Search,
  CheckCircle2,
} from "lucide-react";

import { cn } from "../../lib/util";
import { SearchBar } from "../common/SearchBar";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return value == null || !Number.isFinite(Number(value))
    ? "—"
    : currencyFormatter.format(Number(value));
}

function getSaleDate(value) {
  if (value == null) return null;

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = getSaleDate(value);

  return date
    ? date.toLocaleString("en-GH", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
}

const paymentLabels = {
  cash: "Cash",
  momo: "Mobile Money",
  card: "Card",
  credit: "Credit",
  mixed: "Mixed payment",
};

// Only completed and partially returned sales qualify for returns.
function isReturnEligible(sale) {
  return (
    Boolean(sale?.id) &&
    ["completed", "partially_returned"].includes(sale.status)
  );
}

// Display a transaction that can be selected for a return.
function SaleOption({
  sale,
  selected,
  onSelect,
  disabled,
}) {
  const partiallyReturned =
    sale.status === "partially_returned";

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={() => onSelect(sale)}
      className={cn(
        "flex w-full items-start gap-3 rounded-card border p-4",
        "text-left transition-all duration-200 ease-smooth",
        "disabled:opacity-50",
        selected
          ? "border-primary bg-primary-light"
          : "border-border bg-surface hover:border-primary/40 hover:bg-muted/40"
      )}
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-light text-primary">
        <ReceiptText
          className="size-5"
          strokeWidth={1.8}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">
            {sale.saleNumber || sale.id}
          </p>

          <Badge
            size="sm"
            variant={partiallyReturned ? "warning" : "success"}
          >
            {partiallyReturned
              ? "Partially returned"
              : "Completed"}
          </Badge>
        </div>

        <p className="mt-1 text-xs text-muted-foreground">
          {formatDate(sale.createdAt)}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {paymentLabels[sale.paymentMethod] || "—"}
          </span>

          {sale.itemCount != null && (
            <span>
              {sale.itemCount}{" "}
              {Number(sale.itemCount) === 1
                ? "item"
                : "items"}
            </span>
          )}

          {sale.customerName && (
            <span>{sale.customerName}</span>
          )}
        </div>

        {partiallyReturned && sale.returnedAmount != null && (
          <p className="mt-2 text-xs text-warning">
            Previously returned:{" "}
            {formatCurrency(sale.returnedAmount)}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-3">
        <p className="text-sm font-semibold tabular-nums">
          {formatCurrency(sale.total)}
        </p>

        {selected ? (
          <CheckCircle2 className="size-5 text-primary" />
        ) : (
          <ArrowRight className="size-4 text-muted-foreground" />
        )}
      </div>
    </button>
  );
}

// Find and select the original transaction for a customer return.
function ReturnSalePicker({
  sales = [],
  loading = false,
  disabled = false,
  selectedSaleId,
  onSelect,
  onSearch,
  onGetSaleDetails,
  className,
}) {
  const [search, setSearch] = useState("");
  const [retrieving, setRetrieving] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const isBusy =
    loading || disabled || retrieving || searching;

  // Exclude transactions that have already been fully returned.
  const eligibleSales = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sales
      .filter(isReturnEligible)
      .filter((sale) => {
        if (!query) return true;

        return [
          sale.id,
          sale.saleNumber,
          sale.customerName,
          sale.cashierName,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query)
        );
      })
      .sort(
        (a, b) =>
          (getSaleDate(b.createdAt)?.getTime() ?? 0) -
          (getSaleDate(a.createdAt)?.getTime() ?? 0)
      );
  }, [sales, search]);

  // Allow historical transaction lookup through the parent service.
  async function handleSearch(event) {
    event.preventDefault();

    if (isBusy || !onSearch || !search.trim()) return;

    setSearching(true);
    setError("");

    try {
      await onSearch(search.trim());
    } catch (err) {
      setError(
        err?.message ||
          "Unable to search transactions. Please try again."
      );
    } finally {
      setSearching(false);
    }
  }

  // Retrieve complete transaction details before starting a return.
  async function handleSelect(sale) {
    if (isBusy || !onSelect || !isReturnEligible(sale)) {
      return;
    }

    setRetrieving(true);
    setError("");

    try {
      let details = sale;

      // Retrieve the latest sale details when a service is available.
      if (onGetSaleDetails) {
        details = await onGetSaleDetails(sale.id);
      }

      if (!details || details.id !== sale.id) {
        throw new Error("Transaction details could not be found.");
      }

      if (!isReturnEligible(details)) {
        throw new Error(
          "This transaction is no longer eligible for a return."
        );
      }

      if (
        !Array.isArray(details.items) ||
        details.items.length === 0
      ) {
        throw new Error(
          "The original transaction items are unavailable."
        );
      }

      await onSelect(details);
    } catch (err) {
      setError(
        err?.message ||
          "Unable to retrieve the selected transaction."
      );
    } finally {
      setRetrieving(false);
    }
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Transaction search */}
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Select Original Sale
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Find the original transaction using its receipt number,
          customer name or cashier.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2"
      >
        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value);
            setError("");
          }}
          placeholder="Search transactions..."
          ariaLabel="Search original sale"
          className="min-w-0 flex-1 sm:max-w-none"
          disabled={isBusy}
        />

        {onSearch && (
          <Button
            type="submit"
            variant="outline"
            loading={searching}
            disabled={isBusy || !search.trim()}
          >
            <Search className="size-4" />
            Search
          </Button>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-control bg-destructive-light p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {retrieving && (
        <div
          role="status"
          className="rounded-control bg-info-light p-3 text-sm text-info"
        >
          Retrieving transaction details...
        </div>
      )}

      {/* Eligible transactions */}
      {loading || searching ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton
              key={index}
              className="h-28 rounded-card"
            />
          ))}
        </div>
      ) : eligibleSales.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={
            search.trim()
              ? "No matching transactions"
              : "No eligible transactions"
          }
          description={
            search.trim()
              ? "Try another receipt number or customer name."
              : "Completed and partially returned sales will appear here."
          }
          compact
          action={
            search.trim() ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setError("");
                }}
              >
                Clear Search
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {eligibleSales.length} eligible{" "}
            {eligibleSales.length === 1
              ? "transaction"
              : "transactions"}
          </p>

          <div className="max-h-96 space-y-2 overflow-y-auto overscroll-contain p-1">
            {eligibleSales.map((sale) => (
              <SaleOption
                key={sale.id}
                sale={sale}
                selected={selectedSaleId === sale.id}
                disabled={isBusy || !onSelect}
                onSelect={handleSelect}
              />
            ))}
          </div>
        </>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Returns must be linked to an original transaction.
        Fully returned sales cannot be selected again.
      </p>
    </div>
  );
}

export { ReturnSalePicker, isReturnEligible };