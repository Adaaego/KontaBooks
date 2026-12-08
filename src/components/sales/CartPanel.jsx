import { useState } from "react";
import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  Banknote,
  Smartphone,
  CreditCard,
  Wallet,
  ArrowRight,
} from "lucide-react";

import { cn } from "../../lib/util";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";
import { EmptyState } from "../ui/EmptyState";
import { ConfirmDialog } from "../common/ConfirmDialog";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../ui/Card";

const paymentMethods = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "momo", label: "MoMo", icon: Smartphone },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "credit", label: "Credit", icon: Wallet },
];

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

// Calculate monetary values in pesewas to avoid rounding errors.
function toPesewas(value) {
  return Math.round(Number(value) * 100);
}

// Display an individual product in the shopping cart.
function CartItem({
  item,
  onQuantityChange,
  onRemove,
  disabled,
}) {
  const quantity = Number(item.quantity);
  const availableStock = Number(item.stockQuantity);

  const hasValidStock =
    item.stockQuantity != null &&
    Number.isSafeInteger(availableStock) &&
    availableStock >= 0;

  const insufficientStock =
    !hasValidStock || quantity > availableStock;

  const lineTotal =
    (toPesewas(item.sellingPrice) * quantity) / 100;

  return (
    <div className="space-y-3 border-b border-border py-4 last:border-b-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {item.name}
          </p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatCurrency(item.sellingPrice)} per unit
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          aria-label={`Remove ${item.name}`}
          className="shrink-0 text-muted-foreground hover:bg-destructive-light hover:text-destructive"
          onClick={() => onRemove(item.productId)}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3">
        {/* Quantity controls */}
        <div className="inline-flex items-center rounded-control border border-border bg-surface">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={disabled || quantity <= 1}
            aria-label={`Decrease quantity of ${item.name}`}
            onClick={() =>
              onQuantityChange(item.productId, quantity - 1)
            }
          >
            <Minus className="size-3.5" />
          </Button>

          <span
            aria-live="polite"
            className="min-w-9 px-2 text-center text-sm font-medium tabular-nums"
          >
            {quantity}
          </span>

          <Button
            variant="ghost"
            size="icon-sm"
            disabled={
              disabled ||
              !hasValidStock ||
              quantity >= availableStock
            }
            aria-label={`Increase quantity of ${item.name}`}
            onClick={() =>
              onQuantityChange(item.productId, quantity + 1)
            }
          >
            <Plus className="size-3.5" />
          </Button>
        </div>

        <p className="font-semibold tabular-nums text-foreground">
          {formatCurrency(lineTotal)}
        </p>
      </div>

      {insufficientStock && (
        <p role="alert" className="text-xs text-destructive">
          {hasValidStock
            ? `Only ${availableStock} units available.`
            : "Available stock could not be verified."}
        </p>
      )}
    </div>
  );
}

// Manage cart quantities, payment selection and checkout.
function CartPanel({
  items = [],
  customers = [],
  onQuantityChange,
  onRemove,
  onClear,
  onCheckout,
  allowCredit = true,
  loading = false,
  className,
}) {
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountReceived, setAmountReceived] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isBusy = loading || submitting;
  const hasItems = items.length > 0;

  const selectedPaymentMethod =
    !allowCredit && paymentMethod === "credit"
      ? "cash"
      : paymentMethod;

  const isCash = selectedPaymentMethod === "cash";
  const isCredit = selectedPaymentMethod === "credit";

  // Validate cart data before calculating the checkout total.
  const hasInvalidItems = items.some((item) => {
    const quantity = Number(item.quantity);
    const stock = Number(item.stockQuantity);
    const price = Number(item.sellingPrice);

    return (
      !item.productId ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      item.stockQuantity == null ||
      !Number.isSafeInteger(stock) ||
      stock < quantity ||
      item.sellingPrice == null ||
      !Number.isFinite(price) ||
      price <= 0 ||
      toPesewas(price) <= 0
    );
  });

  const totalQuantity = items.reduce(
    (total, item) => total + Number(item.quantity),
    0
  );

  const totalPesewas = items.reduce(
    (total, item) =>
      total +
      toPesewas(item.sellingPrice) * Number(item.quantity),
    0
  );

  const total = totalPesewas / 100;

  const hasCashAmount = amountReceived.trim() !== "";
  const receivedPesewas = toPesewas(amountReceived);

  const validCashAmount =
    !hasCashAmount ||
    (
      Number.isSafeInteger(receivedPesewas) &&
      receivedPesewas >= totalPesewas
    );

  const change =
    isCash && hasCashAmount && validCashAmount
      ? (receivedPesewas - totalPesewas) / 100
      : 0;

  const selectedCustomer = customers.find(
    (customer) =>
      customer.id === customerId &&
      customer.status !== "archived"
  );

  const canCheckout =
    hasItems &&
    !hasInvalidItems &&
    Number.isSafeInteger(totalPesewas) &&
    totalPesewas > 0 &&
    (!isCash || validCashAmount) &&
    (!isCredit || Boolean(selectedCustomer)) &&
    Boolean(onCheckout) &&
    !isBusy;

  function handlePaymentChange(method) {
    setPaymentMethod(method);
    setAmountReceived("");
    setCustomerId("");
    setError("");
  }

  function resetPayment() {
    setPaymentMethod("cash");
    setAmountReceived("");
    setCustomerId("");
    setError("");
  }

  async function handleClear() {
    await onClear?.();
    resetPayment();
  }

  // Pass the checkout request to the parent for processing.
  async function handleCheckout(event) {
    event.preventDefault();

    if (!canCheckout) return;

    setSubmitting(true);
    setError("");

    const payload = {
      items: items.map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity),
        sellingPrice: toPesewas(item.sellingPrice) / 100,
      })),
      totalQuantity,
      total,
      paymentMethod: selectedPaymentMethod,
      amountPaid: isCredit ? 0 : total,
      amountReceived: isCash
        ? hasCashAmount
          ? receivedPesewas / 100
          : total
        : null,
      change,
      customerId: isCredit ? customerId : null,
    };

    try {
      await onCheckout(payload);
      resetPayment();
    } catch (err) {
      setError(
        err?.message ||
          "Unable to complete the sale. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Card className={cn("flex flex-col", className)}>
        <CardHeader className="border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-control bg-primary-light text-primary">
                <ShoppingCart
                  className="size-5"
                  strokeWidth={1.8}
                />
              </div>

              <div>
                <CardTitle>Current Sale</CardTitle>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  {totalQuantity}{" "}
                  {totalQuantity === 1 ? "item" : "items"} in cart
                </p>
              </div>
            </div>

            {hasItems && onClear && (
              <Button
                variant="ghost"
                size="sm"
                disabled={isBusy}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => setClearDialogOpen(true)}
              >
                Clear
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col">
          {!hasItems ? (
            <EmptyState
              icon={ShoppingCart}
              title="Your cart is empty"
              description="Select products to begin recording a sale."
              compact
            />
          ) : (
            <form
              onSubmit={handleCheckout}
              className="flex flex-1 flex-col"
            >
              {/* Selected products */}
              <div className="max-h-96 overflow-y-auto overscroll-contain">
                {items.map((item) => (
                  <CartItem
                    key={item.productId}
                    item={item}
                    disabled={isBusy}
                    onQuantityChange={(id, quantity) => {
                      setError("");
                      onQuantityChange?.(id, quantity);
                    }}
                    onRemove={(id) => {
                      setError("");
                      onRemove?.(id);
                    }}
                  />
                ))}
              </div>

              {/* Transaction total */}
              <div className="mt-4 space-y-3 border-t border-border pt-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Subtotal
                  </span>

                  <span className="font-medium tabular-nums">
                    {formatCurrency(total)}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-card bg-primary-light p-4">
                  <span className="font-medium text-primary">
                    Total
                  </span>

                  <span className="text-2xl font-semibold tracking-tight tabular-nums text-primary">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>

              {/* Payment selection */}
              <fieldset
                disabled={isBusy}
                className="mt-6 space-y-3"
              >
                <legend className="mb-3 text-sm font-semibold">
                  Payment method
                </legend>

                <div className="grid grid-cols-2 gap-2">
                  {paymentMethods
                    .filter(
                      (method) =>
                        allowCredit || method.value !== "credit"
                    )
                    .map((method) => {
                      const Icon = method.icon;

                      const selected =
                        selectedPaymentMethod === method.value;

                      return (
                        <button
                          key={method.value}
                          type="button"
                          aria-pressed={selected}
                          disabled={isBusy}
                          onClick={() =>
                            handlePaymentChange(method.value)
                          }
                          className={cn(
                            "flex items-center justify-center gap-2",
                            "rounded-control border px-3 py-3",
                            "text-sm font-medium",
                            "transition-colors duration-200",
                            "disabled:opacity-50",
                            selected
                              ? "border-primary bg-primary-light text-primary"
                              : "border-border bg-surface text-secondary-foreground hover:bg-muted"
                          )}
                        >
                          <Icon className="size-4" />
                          {method.label}
                        </button>
                      );
                    })}
                </div>

                {/* Cash received and change calculation */}
                {isCash && (
                  <div className="animate-fade-in space-y-3 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="cash-received">
                        Cash received (GH₵)
                      </Label>

                      <Input
                        id="cash-received"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={amountReceived}
                        placeholder={total.toFixed(2)}
                        aria-invalid={!validCashAmount}
                        onChange={(event) => {
                          setAmountReceived(event.target.value);
                          setError("");
                        }}
                      />

                      <p className="text-xs text-muted-foreground">
                        Leave blank for exact payment.
                      </p>
                    </div>

                    {!validCashAmount && (
                      <p role="alert" className="text-xs text-destructive">
                        Cash received must cover the sale total.
                      </p>
                    )}

                    <div className="flex items-center justify-between rounded-control bg-muted p-3">
                      <span className="text-sm text-muted-foreground">
                        Change due
                      </span>

                      <span className="font-semibold tabular-nums">
                        {validCashAmount
                          ? formatCurrency(change)
                          : "—"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Associate credit sales with an existing customer */}
                {isCredit && (
                  <div className="animate-fade-in space-y-2 pt-2">
                    <Label htmlFor="credit-customer" required>
                      Customer
                    </Label>

                    <select
                      id="credit-customer"
                      value={customerId}
                      required
                      onChange={(event) => {
                        setCustomerId(event.target.value);
                        setError("");
                      }}
                      className="h-10 w-full rounded-control border border-input bg-surface px-3 text-sm text-foreground"
                    >
                      <option value="">
                        Select a customer
                      </option>

                      {customers
                        .filter(
                          (customer) =>
                            customer.status !== "archived"
                        )
                        .map((customer) => (
                          <option
                            key={customer.id}
                            value={customer.id}
                          >
                            {customer.name}
                            {customer.phone
                              ? ` — ${customer.phone}`
                              : ""}
                          </option>
                        ))}
                    </select>

                    <div className="rounded-control bg-warning-light p-3 text-xs leading-relaxed text-warning">
                      This sale will be recorded as an outstanding
                      customer debt of {formatCurrency(total)}.
                    </div>
                  </div>
                )}
              </fieldset>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-control bg-destructive-light p-3 text-sm text-destructive"
                >
                  {error}
                </div>
              )}

              {/* Checkout action */}
              <div className="mt-auto pt-6">
                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={isBusy}
                  loadingText="Recording sale..."
                  disabled={!canCheckout}
                >
                  {isCredit ? "Record Credit Sale" : "Complete Sale"}

                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={clearDialogOpen}
        onOpenChange={setClearDialogOpen}
        title="Clear current sale?"
        description="All products will be removed from the current cart."
        confirmLabel="Clear Cart"
        variant="destructive"
        onConfirm={handleClear}
      />
    </>
  );
}

export { CartPanel };