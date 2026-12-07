import { ReceiptText, Eye } from "lucide-react";
import { cn } from "../../lib/util";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "../ui/Table";

import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { TableSkeleton } from "../ui/Skeleton";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  minimumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-GH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const paymentMethods = {
  cash: "Cash",
  momo: "Mobile Money",
  card: "Card",
  credit: "Credit",
  mixed: "Mixed payment",
};

const saleStatuses = {
  completed: {
    label: "Completed",
    variant: "success",
  },
  partially_returned: {
    label: "Partially returned",
    variant: "warning",
  },
  returned: {
    label: "Returned",
    variant: "destructive",
  },
};

// Format transaction dates from standard dates or Firestore timestamps.
function formatSaleDate(value) {
  if (!value) return "—";

  const date =
    typeof value.toDate === "function"
      ? value.toDate()
      : new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : dateFormatter.format(date);
}

function formatCurrency(value) {
  if (value == null) return "—";

  const amount = Number(value);

  return Number.isFinite(amount)
    ? currencyFormatter.format(amount)
    : "—";
}

// Display transaction status using consistent semantic colours.
function SaleStatus({ status }) {
  const config = saleStatuses[status];

  return (
    <Badge variant={config?.variant ?? "neutral"}>
      {config?.label ?? "Unknown"}
    </Badge>
  );
}

// Display recorded sales across the dashboard and sales module.
function SalesTable({
  sales = [],
  loading = false,
  compact = false,
  showCashier = false,
  onViewSale,
  emptyAction,
  className,
}) {
  const columnCount =
    5 +
    (compact ? 0 : 1) +
    (showCashier ? 1 : 0) +
    (onViewSale ? 1 : 0);

  if (loading) {
    return (
      <TableSkeleton
        rows={5}
        columns={columnCount}
        className={className}
      />
    );
  }

  if (sales.length === 0) {
    return (
      <div className={cn("py-8", className)}>
        <EmptyState
          icon={ReceiptText}
          title="No sales found"
          description="Recorded sales will appear here for the selected period."
          action={emptyAction}
          compact={compact}
        />
      </div>
    );
  }

  return (
    <div className={cn("min-w-0", className)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Sale ID</TableHead>
            <TableHead>Date & Time</TableHead>

            {!compact && (
              <TableHead>Items</TableHead>
            )}

            <TableHead>Payment Method</TableHead>

            {showCashier && (
              <TableHead>Recorded By</TableHead>
            )}

            <TableHead className="text-right">
              Total
            </TableHead>

            <TableHead>Status</TableHead>

            {onViewSale && (
              <TableHead className="w-12 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>

        <TableBody>
          {sales.map((sale) => (
            <TableRow key={sale.id}>
              {/* Unique transaction reference */}
              <TableCell className="whitespace-nowrap font-medium text-foreground">
                {sale.saleNumber ?? sale.id}
              </TableCell>

              <TableCell className="whitespace-nowrap text-muted-foreground">
                {formatSaleDate(sale.createdAt)}
              </TableCell>

              {!compact && (
                <TableCell className="tabular-nums">
                  {sale.itemCount ?? "—"}
                </TableCell>
              )}

              <TableCell className="whitespace-nowrap">
                {paymentMethods[sale.paymentMethod] ?? "—"}
              </TableCell>

              {showCashier && (
                <TableCell className="whitespace-nowrap">
                  {sale.cashierName ?? "—"}
                </TableCell>
              )}

              <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                {formatCurrency(sale.total)}
              </TableCell>

              <TableCell className="whitespace-nowrap">
                <SaleStatus status={sale.status} />
              </TableCell>

              {onViewSale && (
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onViewSale(sale)}
                    aria-label={`View sale ${sale.saleNumber ?? sale.id}`}
                    title="View sale details"
                  >
                    <Eye className="size-4" />
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export { SalesTable, SaleStatus };