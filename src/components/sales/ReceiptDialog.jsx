import { useId, useRef } from "react";
import {
  Printer,
  ReceiptText,
  CheckCircle2,
  Info,
} from "lucide-react";

import { Button } from "../ui/Button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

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

function formatCurrency(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return currencyFormatter.format(Number(value));
}

// Support JavaScript dates and Firestore timestamps.
function formatDate(value) {
  if (!value) return "—";

  const date = value?.toDate
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Determine whether a transaction qualifies for receipt printing.
function isReceiptEligible(sale, minimumReceiptValue = 0) {
  const total = Number(sale?.total);
  const minimum = Number(minimumReceiptValue);

  return (
    sale?.total != null &&
    Number.isFinite(total) &&
    total > 0 &&
    Number.isFinite(minimum) &&
    minimum >= 0 &&
    Math.round(total * 100) >= Math.round(minimum * 100)
  );
}

// Render the original transaction using historical sale information.
function ReceiptPreview({
  sale,
  business,
  receiptId,
  receiptRef,
}) {
  const items = sale.items ?? [];
  const isCredit = sale.paymentMethod === "credit";

  return (
    <div
      id={receiptId}
      ref={receiptRef}
      className="mx-auto w-full max-w-sm rounded-card border border-border bg-white p-5 text-slate-900"
    >
      {/* Business information */}
      <div className="border-b border-dashed border-slate-300 pb-4 text-center">
        <h2 className="text-lg font-bold">
          {business?.name || "Sales Receipt"}
        </h2>

        {business?.address && (
          <p className="mt-1 text-xs">
            {business.address}
          </p>
        )}

        {business?.phone && (
          <p className="mt-1 text-xs">
            {business.phone}
          </p>
        )}

        <p className="mt-3 text-xs font-semibold uppercase tracking-widest">
          {isCredit ? "Credit Sale Receipt" : "Sales Receipt"}
        </p>
      </div>

      {/* Transaction information */}
      <div className="space-y-1.5 border-b border-dashed border-slate-300 py-4 text-xs">
        <div className="flex justify-between gap-3">
          <span>Receipt No.</span>
          <span className="text-right font-medium">
            {sale.saleNumber || sale.id || "—"}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span>Date</span>
          <span className="text-right">
            {formatDate(sale.createdAt)}
          </span>
        </div>

        {sale.cashierName && (
          <div className="flex justify-between gap-3">
            <span>Served by</span>
            <span className="text-right">
              {sale.cashierName}
            </span>
          </div>
        )}

        {sale.customerName && (
          <div className="flex justify-between gap-3">
            <span>Customer</span>
            <span className="text-right">
              {sale.customerName}
            </span>
          </div>
        )}
      </div>

      {/* Purchased products */}
      <div className="border-b border-dashed border-slate-300 py-4">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="pb-2 text-left font-semibold">
                Item
              </th>

              <th className="pb-2 text-center font-semibold">
                Qty
              </th>

              <th className="pb-2 text-right font-semibold">
                Amount
              </th>
            </tr>
          </thead>

          <tbody>
            {items.map((item, index) => {
              const lineTotal =
                item.lineTotal ??
                (
                  Math.round(Number(item.sellingPrice) * 100) *
                  Number(item.quantity)
                ) / 100;

              return (
                <tr key={item.id ?? `${item.productId}-${index}`}>
                  <td className="py-2 pr-2 align-top">
                    <p className="font-medium">
                      {item.name || item.productName || "Product"}
                    </p>

                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatCurrency(item.sellingPrice)} each
                    </p>
                  </td>

                  <td className="py-2 text-center align-top tabular-nums">
                    {item.quantity}
                  </td>

                  <td className="whitespace-nowrap py-2 text-right align-top tabular-nums">
                    {formatCurrency(lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Transaction totals and payment details */}
      <div className="space-y-2 border-b border-dashed border-slate-300 py-4 text-xs">
        <div className="flex justify-between gap-3 text-base font-bold">
          <span>Total</span>

          <span className="tabular-nums">
            {formatCurrency(sale.total)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span>Payment method</span>

          <span className="font-medium">
            {paymentLabels[sale.paymentMethod] || "—"}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span>Amount paid</span>

          <span className="tabular-nums">
            {formatCurrency(sale.amountPaid)}
          </span>
        </div>

        {sale.paymentMethod === "cash" && (
          <>
            <div className="flex justify-between gap-3">
              <span>Cash received</span>

              <span className="tabular-nums">
                {formatCurrency(sale.amountReceived)}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span>Change</span>

              <span className="tabular-nums">
                {formatCurrency(sale.change)}
              </span>
            </div>
          </>
        )}

        {isCredit && (
          <div className="flex justify-between gap-3 font-semibold">
            <span>Credit at time of sale</span>

            <span className="tabular-nums">
              {formatCurrency(
                sale.amountPaid == null
                  ? null
                  : Math.max(
                      0,
                      Number(sale.total) -
                        Number(sale.amountPaid)
                    )
              )}
            </span>
          </div>
        )}
      </div>

      {/* Receipt footer */}
      <div className="pt-4 text-center text-xs">
        <p>
          {business?.receiptFooter ||
            "Thank you for your patronage!"}
        </p>

        <p className="mt-3 text-[10px] text-slate-500">
          Powered by KontaBooks
        </p>
      </div>
    </div>
  );
}

// Display and print receipts for completed transactions.
function ReceiptDialog({
  open,
  onOpenChange,
  sale,
  business,
  minimumReceiptValue = 0,
  showSuccess = false,
}) {
  const receiptId = useId();
  const receiptRef = useRef(null);

  if (!sale) return null;

  const canPrint = isReceiptEligible(
    sale,
    minimumReceiptValue
  );

  const hasReceiptItems =
    Array.isArray(sale.items) && sale.items.length > 0;

  // Print only the receipt without the surrounding application.
  function handlePrint() {
    if (!canPrint || !hasReceiptItems || !receiptRef.current) {
      return;
    }

    window.print();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptText className="size-5 text-primary" />
            Sales Receipt
          </DialogTitle>

          <DialogDescription>
            Preview the transaction details and print a receipt.
          </DialogDescription>
        </DialogHeader>

        {showSuccess && (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-control bg-success-light p-3 text-sm text-success"
          >
            <CheckCircle2 className="size-5 shrink-0" />
            Sale recorded successfully.
          </div>
        )}

        {/* Scope printing to the selected receipt. */}
        {open && (
          <style>
            {`
              @media print {
                @page {
                  margin: 5mm;
                }

                body * {
                  visibility: hidden !important;
                }

                [id="${receiptId}"],
                [id="${receiptId}"] * {
                  visibility: visible !important;
                }

                body:has([id="${receiptId}"]),
                body:has([id="${receiptId}"]) * {
                  overflow: visible !important;
                  box-shadow: none !important;
                }

                [data-slot="dialog-overlay"] {
                  display: none !important;
                }

                [data-slot="dialog-content"]:has([id="${receiptId}"]) {
                  position: static !important;
                  transform: none !important;
                  translate: none !important;
                  scale: none !important;
                  width: 100% !important;
                  max-width: none !important;
                  max-height: none !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  border: none !important;
                }

                [id="${receiptId}"] {
                  position: absolute !important;
                  top: 0 !important;
                  left: 0 !important;
                  width: 100% !important;
                  max-width: 80mm !important;
                  margin: 0 !important;
                  padding: 2mm !important;
                  border: none !important;
                  border-radius: 0 !important;
                  color: black !important;
                  background: white !important;
                  font-family: monospace !important;
                }

                [id="${receiptId}"] tr {
                  break-inside: avoid;
                }
              }
            `}
          </style>
        )}

        {/* Receipt preview */}
        <div className="rounded-card bg-muted p-3 sm:p-5">
          <ReceiptPreview
            sale={sale}
            business={business}
            receiptId={receiptId}
            receiptRef={receiptRef}
          />
        </div>

        {/* Explain receipt printing restrictions */}
        {!canPrint && (
          <div className="mt-4 flex items-start gap-2 rounded-control bg-info-light p-3 text-sm text-info">
            <Info className="mt-0.5 size-4 shrink-0" />

            <p>
              Receipt printing is unavailable for this transaction.
              The configured minimum receipt value is{" "}
              {formatCurrency(minimumReceiptValue)}.
              The sale remains recorded in your sales history.
            </p>
          </div>
        )}

        {!hasReceiptItems && (
          <div
            role="alert"
            className="mt-4 rounded-control bg-warning-light p-3 text-sm text-warning"
          >
            Transaction items are unavailable. Printing is disabled
            until the complete sale details are loaded.
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange?.(false)}
          >
            Close
          </Button>

          <Button
            disabled={!canPrint || !hasReceiptItems}
            onClick={handlePrint}
          >
            <Printer className="size-4" />
            Print Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export {
  ReceiptDialog,
  ReceiptPreview,
  isReceiptEligible,
};