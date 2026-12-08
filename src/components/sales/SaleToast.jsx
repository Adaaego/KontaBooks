import { CheckCircle2, Printer, X } from "lucide-react";

import { Button } from "../ui/Button";
import { toast } from "../ui/Toast";
import { isReceiptEligible } from "./ReceiptDialog";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

const paymentLabels = {
  cash: "Cash",
  momo: "Mobile Money",
  card: "Card",
  credit: "Credit",
  mixed: "Mixed Payment",
};

// Format transaction amounts for the confirmation notification.
function formatCurrency(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return currencyFormatter.format(Number(value));
}

// Display a lightweight confirmation after a successful sale.
function SaleToast({
  sale,
  toastId,
  minimumReceiptValue = 0,
  onViewReceipt,
}) {
  const isCredit = sale.paymentMethod === "credit";

  const canViewReceipt =
    isReceiptEligible(sale, minimumReceiptValue) &&
    typeof onViewReceipt === "function";

  const change = Number(sale.change ?? 0);

  function handleViewReceipt() {
    onViewReceipt(sale);
    toast.dismiss(toastId);
  }

  return (
    <div
      role="status"
      className="w-full rounded-card border border-border bg-surface p-4 shadow-dropdown"
    >
      <div className="flex items-start gap-3">
        {/* Success indicator */}
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-light text-success">
          <CheckCircle2
            className="size-5"
            strokeWidth={2}
          />
        </div>

        {/* Transaction confirmation */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            {isCredit
              ? "Credit sale recorded"
              : "Sale completed"}
          </p>

          <p className="mt-1 text-lg font-semibold tracking-tight tabular-nums text-foreground">
            {formatCurrency(sale.total)}
          </p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {paymentLabels[sale.paymentMethod] || "Sale"}

            {sale.saleNumber && (
              <> · {sale.saleNumber}</>
            )}
          </p>
        </div>

        {/* Dismiss notification */}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Dismiss sale notification"
          className="-mr-1 -mt-1 shrink-0 text-muted-foreground"
          onClick={() => toast.dismiss(toastId)}
        >
          <X className="size-4" />
        </Button>
      </div>

      {/* Highlight cash change when applicable */}
      {sale.paymentMethod === "cash" && change > 0 && (
        <div className="mt-3 flex items-center justify-between rounded-control bg-primary-light px-3 py-2">
          <span className="text-xs font-medium text-primary">
            Change due
          </span>

          <span className="text-sm font-semibold tabular-nums text-primary">
            {formatCurrency(change)}
          </span>
        </div>
      )}

      {/* Confirm outstanding credit balance */}
      {isCredit && (
        <div className="mt-3 rounded-control bg-warning-light px-3 py-2">
          <p className="text-xs font-medium text-warning">
            Recorded as customer debt
          </p>

          {sale.customerName && (
            <p className="mt-1 text-xs text-warning">
              {sale.customerName}
            </p>
          )}
        </div>
      )}

      {/* Offer receipt access without interrupting checkout */}
      {canViewReceipt && (
        <div className="mt-3 border-t border-border pt-3">
          <Button
            variant="outline"
            size="sm"
            fullWidth
            onClick={handleViewReceipt}
          >
            <Printer className="size-4" />
            View Receipt
          </Button>
        </div>
      )}
    </div>
  );
}

// Trigger the notification only after a sale has been saved successfully.
function showSaleToast({
  sale,
  minimumReceiptValue = 0,
  onViewReceipt,
  duration = 5000,
}) {
  if (!sale) return;

  return toast.custom(
    (toastId) => (
      <SaleToast
        sale={sale}
        toastId={toastId}
        minimumReceiptValue={minimumReceiptValue}
        onViewReceipt={onViewReceipt}
      />
    ),
    {
      id: "sale-confirmation",
      duration,
    }
  );
}

export { SaleToast, showSaleToast };