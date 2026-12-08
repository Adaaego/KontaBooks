import { useState, useRef } from "react";
import {
  Banknote,
  Wallet,
  Info,
} from "lucide-react";

import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";
import { Select } from "../ui/Select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "momo", label: "Mobile Money" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
];

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return value == null || !Number.isFinite(Number(value))
    ? "—"
    : currencyFormatter.format(Number(value));
}

function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

// Convert monetary values to integer pesewas.
function toPesewas(value) {
  if (value == null || value === "") return null;

  const amount = Number(value);
  const pesewas = Math.round(amount * 100);

  return (
    Number.isFinite(amount) &&
    Number.isSafeInteger(pesewas) &&
    amount >= 0
  )
    ? pesewas
    : null;
}

// Calculate the outstanding balance after payments and adjustments.
function getOutstandingBalance(debt) {
  if (!debt) return null;

  const amount = toPesewas(debt.amount);
  const paid = toPesewas(debt.paidAmount ?? 0);
  const adjustments = toPesewas(
    debt.adjustedAmount ?? 0
  );

  if (
    amount == null ||
    paid == null ||
    adjustments == null ||
    paid + adjustments > amount
  ) {
    return null;
  }

  return (amount - paid - adjustments) / 100;
}

// Manage full and partial debt payments.
function PaymentForm({
  debt,
  onSubmit,
  onClose,
  loading,
  onSubmittingChange,
}) {
  const [form, setForm] = useState({
    amount: "",
    paymentMethod: "cash",
    paymentDate: getToday(),
    reference: "",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submitLock = useRef(false);

  const isBusy = loading || submitting;
  const isCustomer = debt.type === "customer";

  const outstanding = getOutstandingBalance(debt);
  const outstandingPesewas = toPesewas(outstanding);
  const paymentPesewas = toPesewas(form.amount);

  const canRecordPayment =
    ["customer", "supplier"].includes(debt.type) &&
    ["unpaid", "partial"].includes(debt.status) &&
    outstandingPesewas != null &&
    outstandingPesewas > 0;

  const validAmount =
    canRecordPayment &&
    /^\d+(\.\d{1,2})?$/.test(form.amount.trim()) &&
    paymentPesewas != null &&
    paymentPesewas > 0 &&
    paymentPesewas <= outstandingPesewas;

  const remainingBalance =
    outstandingPesewas == null
      ? null
      : (
          outstandingPesewas -
          (validAmount ? paymentPesewas : 0)
        ) / 100;

  const isFullPayment =
    validAmount && remainingBalance === 0;

  function updateField(field, value) {
    setError("");

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Populate the full outstanding balance.
  function handlePayFullBalance() {
    if (!canRecordPayment || isBusy) return;

    updateField("amount", outstanding.toFixed(2));
  }

  // Validate the payment before submitting it to storage.
  function validatePayment() {
    if (!debt.id) {
      return "The debt record is unavailable.";
    }

    if (!canRecordPayment) {
      return "This debt is not eligible for payment.";
    }

    if (!validAmount) {
      return "Enter a valid payment amount that does not exceed the outstanding balance.";
    }

    if (
      !paymentMethods.some(
        (method) => method.value === form.paymentMethod
      )
    ) {
      return "Select a valid payment method.";
    }

    if (!form.paymentDate) {
      return "Select the payment date.";
    }

    if (form.paymentDate > getToday()) {
      return "The payment date cannot be in the future.";
    }

    if (
      debt.debtDate &&
      form.paymentDate < debt.debtDate
    ) {
      return "The payment date cannot be earlier than the debt date.";
    }

    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy || submitLock.current) return;

    setError("");

    const validationError = validatePayment();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!onSubmit) {
      setError("Payment storage is not connected yet.");
      return;
    }

    const payload = {
      debtId: debt.id,
      type: debt.type,
      partyId: debt.partyId ?? null,
      amount: paymentPesewas / 100,
      paymentMethod: form.paymentMethod,
      paymentDate: form.paymentDate,
      reference: form.reference.trim(),
      notes: form.notes.trim(),
    };

    submitLock.current = true;
    setSubmitting(true);
    onSubmittingChange?.(true);

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(
        err?.message ||
          "Unable to record this payment. Please try again."
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
      onSubmittingChange?.(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* Existing debt information */}
      <div className="space-y-4 rounded-card border border-border bg-muted/40 p-4">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-light text-primary">
            <Wallet className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              {isCustomer ? "Customer" : "Supplier"}
            </p>

            <p className="mt-0.5 font-semibold">
              {debt.partyName || "—"}
            </p>

            {debt.description && (
              <p className="mt-1 text-xs text-muted-foreground">
                {debt.description}
              </p>
            )}

            {debt.reference && (
              <p className="mt-1 text-xs text-muted-foreground">
                Ref: {debt.reference}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">
              Original debt
            </span>

            <span className="font-medium tabular-nums">
              {formatCurrency(debt.amount)}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">
              Previously paid
            </span>

            <span className="font-medium tabular-nums">
              {formatCurrency(debt.paidAmount ?? 0)}
            </span>
          </div>

          {Number(debt.adjustedAmount ?? 0) > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">
                Debt reductions
              </span>

              <span className="font-medium tabular-nums">
                {formatCurrency(debt.adjustedAmount)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <span className="font-semibold">
              Outstanding Balance
            </span>

            <span className="text-lg font-semibold tabular-nums text-warning">
              {formatCurrency(outstanding)}
            </span>
          </div>
        </div>
      </div>

      {/* Payment amount */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor="payment-amount"
            required
          >
            Payment amount
          </Label>

          <Button
            variant="ghost"
            size="xs"
            disabled={isBusy || !canRecordPayment}
            onClick={handlePayFullBalance}
            className="text-primary"
          >
            Pay Full Balance
          </Button>
        </div>

        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-muted-foreground">
            GH₵
          </span>

          <Input
            id="payment-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            max={outstanding ?? undefined}
            step="0.01"
            value={form.amount}
            required
            disabled={isBusy || !canRecordPayment}
            placeholder="0.00"
            className="pl-12"
            aria-invalid={
              form.amount !== "" && !validAmount
            }
            onChange={(event) =>
              updateField("amount", event.target.value)
            }
          />
        </div>

        {form.amount !== "" && !validAmount && (
          <p className="text-xs text-destructive">
            Enter an amount greater than zero and no more
            than the outstanding balance.
          </p>
        )}
      </div>

      {/* Payment method and transaction date */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label
            htmlFor="payment-method"
            required
          >
            Payment method
          </Label>

          <Select
            id="payment-method"
            value={form.paymentMethod}
            options={paymentMethods}
            disabled={isBusy || !canRecordPayment}
            required
            onChange={(event) =>
              updateField(
                "paymentMethod",
                event.target.value
              )
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="payment-date"
            required
          >
            Payment date
          </Label>

          <Input
            id="payment-date"
            type="date"
            value={form.paymentDate}
            min={debt.debtDate || undefined}
            max={getToday()}
            disabled={isBusy || !canRecordPayment}
            required
            onChange={(event) =>
              updateField(
                "paymentDate",
                event.target.value
              )
            }
          />
        </div>
      </div>

      {/* Optional payment reference */}
      <div className="space-y-1.5">
        <Label htmlFor="payment-reference">
          Payment reference
        </Label>

        <Input
          id="payment-reference"
          value={form.reference}
          maxLength={100}
          disabled={isBusy || !canRecordPayment}
          placeholder="Transaction ID or payment reference"
          onChange={(event) =>
            updateField("reference", event.target.value)
          }
        />
      </div>

      {/* Additional payment notes */}
      <div className="space-y-1.5">
        <Label htmlFor="payment-notes">
          Additional notes
        </Label>

        <textarea
          id="payment-notes"
          rows={3}
          maxLength={1000}
          value={form.notes}
          disabled={isBusy || !canRecordPayment}
          placeholder="Additional information about this payment..."
          onChange={(event) =>
            updateField("notes", event.target.value)
          }
          className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50"
        />
      </div>

      {/* Preview the balance after payment */}
      <div className="space-y-3 rounded-card border border-border bg-muted/40 p-4">
        <h3 className="text-sm font-semibold">
          Payment Summary
        </h3>

        <div className="flex justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            Current balance
          </span>

          <span className="font-medium tabular-nums">
            {formatCurrency(outstanding)}
          </span>
        </div>

        <div className="flex justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            {isCustomer
              ? "Payment received"
              : "Payment made"}
          </span>

          <span className="font-medium tabular-nums text-success">
            {formatCurrency(
              validAmount ? paymentPesewas / 100 : 0
            )}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="font-semibold">
            Remaining Balance
          </span>

          <span
            className={`text-xl font-semibold tabular-nums ${
              isFullPayment
                ? "text-success"
                : "text-foreground"
            }`}
          >
            {formatCurrency(remainingBalance)}
          </span>
        </div>

        {validAmount && (
          <div
            role="status"
            className={`animate-fade-in rounded-control px-3 py-2 text-xs font-medium ${
              isFullPayment
                ? "bg-success-light text-success"
                : "bg-warning-light text-warning"
            }`}
          >
            {isFullPayment
              ? "This payment will fully settle the debt."
              : "This debt will remain partially paid."}
          </div>
        )}
      </div>

      {/* Explain the financial impact of the payment */}
      <div className="flex items-start gap-2 rounded-control bg-info-light p-3 text-xs leading-relaxed text-info">
        <Info className="mt-0.5 size-4 shrink-0" />

        <div className="space-y-1">
          <p>
            {isCustomer
              ? "This records money received from the customer."
              : "This records money paid to the supplier."}
          </p>

          <p>
            The payment reduces the outstanding debt balance
            without creating another sale or changing gross
            profit or inventory.
          </p>

          <p>
            Recording a payment does not initiate a money transfer.
          </p>
        </div>
      </div>

      {!canRecordPayment && (
        <div
          role="alert"
          className="rounded-control bg-warning-light p-3 text-sm text-warning"
        >
          This debt is already settled or its outstanding
          balance is unavailable.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-control bg-destructive-light p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <DialogFooter>
        <Button
          variant="outline"
          disabled={isBusy}
          onClick={onClose}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          loading={isBusy}
          loadingText="Recording..."
          disabled={isBusy || !validAmount}
        >
          <Banknote className="size-4" />
          Record Payment
        </Button>
      </DialogFooter>
    </form>
  );
}

// Reusable payment dialog for customer and supplier debts.
function RecordPaymentDialog({
  open,
  onOpenChange,
  debt,
  loading = false,
  onSubmit,
}) {
  const [submitting, setSubmitting] = useState(false);

  if (!debt) return null;

  const isBusy = loading || submitting;
  const isCustomer = debt.type === "customer";

  function handleOpenChange(nextOpen) {
    if (!nextOpen && isBusy) return;

    onOpenChange?.(nextOpen);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        size="lg"
        showCloseButton={!isBusy}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="size-5 text-primary" />
            {isCustomer
              ? "Record Customer Payment"
              : "Record Supplier Payment"}
          </DialogTitle>

          <DialogDescription>
            {isCustomer
              ? "Record a payment received against the customer's outstanding debt."
              : "Record a payment made against the supplier's outstanding balance."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <PaymentForm
            key={debt.id}
            debt={debt}
            loading={loading}
            onSubmit={onSubmit}
            onSubmittingChange={setSubmitting}
            onClose={() => onOpenChange?.(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export {
  RecordPaymentDialog,
  getOutstandingBalance,
};