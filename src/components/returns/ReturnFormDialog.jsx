import { useMemo, useState, useRef } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Package,
  Info,
  ReceiptText,
} from "lucide-react";

import { cn } from "../../lib/util";

import { ReturnSalePicker } from "./ReturnSalePicker";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";
import { Select } from "../ui/Select";
import { Badge } from "../ui/Badge";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

const returnReasons = [
  { value: "defective", label: "Defective product" },
  { value: "damaged", label: "Damaged product" },
  { value: "expired", label: "Expired product" },
  { value: "wrong_item", label: "Wrong item purchased" },
  { value: "customer_changed_mind", label: "Customer changed mind" },
  { value: "other", label: "Other" },
];

const returnConditions = [
  { value: "sellable", label: "Sellable — return to stock" },
  { value: "unsellable", label: "Unsellable — do not restock" },
];

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function toPesewas(value) {
  return Math.round(Number(value) * 100);
}

// Calculate the quantity remaining after previous returns.
function getReturnableQuantity(item, saleStatus) {
  const purchased = Number(item.quantity);

  // Partially returned sales require explicit return history.
  if (
    saleStatus === "partially_returned" &&
    item.returnedQuantity == null
  ) {
    return 0;
  }

  const returned = Number(item.returnedQuantity ?? 0);
  const pending = Number(item.pendingReturnQuantity ?? 0);

  if (
    ![purchased, returned, pending].every(
      (value) => Number.isSafeInteger(value) && value >= 0
    )
  ) {
    return 0;
  }

  return Math.max(0, purchased - returned - pending);
}

// Initialize return selections using the original sale items.
function initializeItems(sale) {
  return (sale.items ?? []).map((item, index) => ({
    saleItemId: item.id ?? item.saleItemId ?? null,
    productId: item.productId,
    name: item.name || item.productName || "Product",
    brand: item.brand ?? "",
    manufacturer: item.manufacturer ?? "",
    sellingPrice: Number(item.sellingPrice),
    purchasedQuantity: Number(item.quantity),
    returnedQuantity: Number(item.returnedQuantity ?? 0),
    availableQuantity: getReturnableQuantity(
      item,
      sale.status
    ),
    quantity: "",
    reason: "",
    condition: "",
    notes: "",
    key: `${item.id ?? item.productId}-${index}`,
  }));
}

// Display an individual product and its return configuration.
function ReturnItem({
  item,
  onChange,
  disabled,
}) {
  const quantity = Number(item.quantity || 0);
  const selected = quantity > 0;

  const unavailable =
    item.availableQuantity === 0 ||
    !item.productId ||
    !Number.isFinite(item.sellingPrice) ||
    item.sellingPrice <= 0;

  const invalidQuantity =
    item.quantity !== "" &&
    (
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      quantity > item.availableQuantity
    );

  const lineAmount =
    !unavailable && !invalidQuantity
      ? (toPesewas(item.sellingPrice) * quantity) / 100
      : 0;

  return (
    <div
      className={cn(
        "rounded-card border border-border bg-surface p-4",
        "transition-colors duration-200",
        selected && "border-primary/40",
        unavailable && "bg-muted/40"
      )}
    >
      {/* Original product information */}
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-muted text-muted-foreground">
          <Package className="size-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {item.name}
          </p>

          {(item.brand || item.manufacturer) && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[item.brand, item.manufacturer]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}

          <p className="mt-1 text-xs text-muted-foreground">
            Purchased: {item.purchasedQuantity}
            {" · "}
            {formatCurrency(item.sellingPrice)} each
          </p>
        </div>

        <Badge
          size="sm"
          variant={unavailable ? "neutral" : "success"}
        >
          {unavailable
            ? "Unavailable"
            : `${item.availableQuantity} returnable`}
        </Badge>
      </div>

      {/* Return quantity */}
      {!unavailable && (
        <div className="mt-4 space-y-1.5">
          <Label htmlFor={`quantity-${item.key}`}>
            Return quantity
          </Label>

          <Input
            id={`quantity-${item.key}`}
            type="number"
            min={0}
            max={item.availableQuantity}
            step={1}
            value={item.quantity}
            placeholder="0"
            disabled={disabled}
            aria-invalid={invalidQuantity}
            onChange={(event) =>
              onChange("quantity", event.target.value)
            }
          />

          {invalidQuantity && (
            <p className="text-xs text-destructive">
              Enter a whole number between 0 and{" "}
              {item.availableQuantity}.
            </p>
          )}
        </div>
      )}

      {/* Configure selected return items */}
      {selected && !unavailable && (
        <div className="mt-4 animate-slide-up space-y-4 border-t border-border pt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor={`reason-${item.key}`}
                required
              >
                Return reason
              </Label>

              <Select
                id={`reason-${item.key}`}
                value={item.reason}
                options={returnReasons}
                placeholder="Select reason"
                disabled={disabled}
                required
                onChange={(event) =>
                  onChange("reason", event.target.value)
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor={`condition-${item.key}`}
                required
              >
                Product condition
              </Label>

              <Select
                id={`condition-${item.key}`}
                value={item.condition}
                options={returnConditions}
                placeholder="Select condition"
                disabled={disabled}
                required
                onChange={(event) =>
                  onChange("condition", event.target.value)
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor={`notes-${item.key}`}
              required={item.reason === "other"}
            >
              Additional notes
            </Label>

            <textarea
              id={`notes-${item.key}`}
              value={item.notes}
              rows={2}
              maxLength={500}
              disabled={disabled}
              required={item.reason === "other"}
              placeholder="Provide additional details..."
              onChange={(event) =>
                onChange("notes", event.target.value)
              }
              className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50"
            />
          </div>

          {/* Explain the inventory impact after approval */}
          {item.condition && (
            <div
              className={cn(
                "rounded-control px-3 py-2 text-xs",
                item.condition === "sellable"
                  ? "bg-success-light text-success"
                  : "bg-warning-light text-warning"
              )}
            >
              {item.condition === "sellable"
                ? "Returned quantity will be added back to available stock after approval."
                : "Returned quantity will be recorded but will not be added back to available stock."}
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Return value
            </span>

            <span className="text-sm font-semibold tabular-nums">
              {formatCurrency(lineAmount)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// Manage the return request workflow.
function ReturnForm({
  sales,
  salesLoading,
  initialSale,
  onSearchSales,
  onGetSaleDetails,
  onSubmit,
  onClose,
  loading,
  onSubmittingChange,
}) {
  const [sale, setSale] = useState(initialSale ?? null);

  const [items, setItems] = useState(() =>
    initialSale ? initializeItems(initialSale) : []
  );

  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submitLock = useRef(false);

  const isBusy = loading || submitting;

  const selectedItems = useMemo(
    () =>
      items.filter(
        (item) => Number(item.quantity) > 0
      ),
    [items]
  );

  // Calculate the proposed return value using historical prices.
  const summary = useMemo(() => {
    let totalQuantity = 0;
    let totalAmount = 0;
    let restockQuantity = 0;
    let unsellableQuantity = 0;

    selectedItems.forEach((item) => {
      const quantity = Number(item.quantity);

      if (
        !Number.isSafeInteger(quantity) ||
        quantity > item.availableQuantity ||
        !Number.isFinite(item.sellingPrice) ||
        item.sellingPrice <= 0
      ) {
        return;
      }

      totalQuantity += quantity;

      totalAmount +=
        toPesewas(item.sellingPrice) * quantity;

      if (item.condition === "sellable") {
        restockQuantity += quantity;
      }

      if (item.condition === "unsellable") {
        unsellableQuantity += quantity;
      }
    });

    return {
      totalQuantity,
      totalAmount: totalAmount / 100,
      restockQuantity,
      unsellableQuantity,
    };
  }, [selectedItems]);

  function handleSelectSale(selectedSale) {
    setSale(selectedSale);
    setItems(initializeItems(selectedSale));
    setNotes("");
    setError("");
  }

  function handleChangeSale() {
    if (isBusy) return;

    setSale(null);
    setItems([]);
    setNotes("");
    setError("");
  }

  function handleItemChange(key, field, value) {
    if (isBusy) return;

    setError("");

    setItems((previous) =>
      previous.map((item) =>
        item.key === key
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  // Validate the request before sending it for approval.
  function validateReturn() {
    if (!sale?.id) {
      return "Select the original transaction.";
    }

    if (
      !["completed", "partially_returned"].includes(
        sale.status
      )
    ) {
      return "This transaction is not eligible for returns.";
    }

    if (selectedItems.length === 0) {
      return "Select at least one product to return.";
    }

    for (const item of items) {
      const quantity = Number(item.quantity || 0);

      if (
        !Number.isSafeInteger(quantity) ||
        quantity < 0 ||
        quantity > item.availableQuantity
      ) {
        return `Invalid return quantity for ${item.name}.`;
      }

      if (quantity === 0) continue;

      if (
        !item.productId ||
        !Number.isFinite(item.sellingPrice) ||
        item.sellingPrice <= 0
      ) {
        return `Invalid original sale information for ${item.name}.`;
      }

      if (
        !returnReasons.some(
          (reason) => reason.value === item.reason
        )
      ) {
        return `Select a return reason for ${item.name}.`;
      }

      if (
        !returnConditions.some(
          (condition) => condition.value === item.condition
        )
      ) {
        return `Select the product condition for ${item.name}.`;
      }

      if (
        ["defective", "damaged", "expired"].includes(
          item.reason
        ) &&
        item.condition === "sellable"
      ) {
        return `${item.name} cannot be restocked with the selected return reason.`;
      }

      if (item.reason === "other" && !item.notes.trim()) {
        return `Provide additional notes for ${item.name}.`;
      }
    }

    const originalTotal = Number(sale.total);
    const previouslyReturned = Number(
      sale.returnedAmount ?? 0
    );

    if (
      sale.total == null ||
      !Number.isFinite(originalTotal) ||
      !Number.isFinite(previouslyReturned) ||
      originalTotal <= 0 ||
      previouslyReturned < 0 ||
      previouslyReturned > originalTotal
    ) {
      return "The original transaction amount is invalid.";
    }

    if (
      sale.status === "partially_returned" &&
      sale.returnedAmount == null
    ) {
      return "Previous return information is unavailable.";
    }

    const remainingValue =
      toPesewas(originalTotal) -
      toPesewas(previouslyReturned);

    if (
      summary.totalAmount <= 0 ||
      toPesewas(summary.totalAmount) > remainingValue
    ) {
      return "The return value exceeds the remaining transaction value.";
    }

    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy || submitLock.current) return;

    setError("");

    const validationError = validateReturn();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!onSubmit) {
      setError("Returns storage is not connected yet.");
      return;
    }

    const payload = {
      saleId: sale.id,
      saleNumber: sale.saleNumber ?? null,
      customerId: sale.customerId ?? null,
      paymentMethod: sale.paymentMethod,
      items: selectedItems.map((item) => ({
        saleItemId: item.saleItemId,
        productId: item.productId,
        name: item.name,
        brand: item.brand,
        manufacturer: item.manufacturer,
        quantity: Number(item.quantity),
        sellingPrice: item.sellingPrice,
        returnAmount:
          (
            toPesewas(item.sellingPrice) *
            Number(item.quantity)
          ) / 100,
        reason: item.reason,
        condition: item.condition,
        restock: item.condition === "sellable",
        notes: item.notes.trim(),
      })),
      totalQuantity: summary.totalQuantity,
      totalAmount: summary.totalAmount,
      restockQuantity: summary.restockQuantity,
      unsellableQuantity: summary.unsellableQuantity,
      notes: notes.trim(),
      status: "pending",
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
          "Unable to submit the return request."
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
      onSubmittingChange?.(false);
    }
  }

  // Select the original transaction before configuring the return.
  if (!sale) {
    return (
      <>
        <ReturnSalePicker
          sales={sales}
          loading={salesLoading}
          disabled={isBusy}
          onSelect={handleSelectSale}
          onSearch={onSearchSales}
          onGetSaleDetails={onGetSaleDetails}
        />

        <DialogFooter>
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={onClose}
          >
            Cancel
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* Selected transaction */}
      <div className="flex items-start gap-3 rounded-card border border-border bg-muted/40 p-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-light text-primary">
          <ReceiptText className="size-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            Original transaction
          </p>

          <p className="mt-0.5 font-semibold">
            {sale.saleNumber || sale.id}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Original value:{" "}
            {formatCurrency(Number(sale.total))}
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          disabled={isBusy}
          onClick={handleChangeSale}
        >
          <ArrowLeft className="size-4" />
          Change
        </Button>
      </div>

      {/* Product selection */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold">
            Products to Return
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            Enter the quantity and condition of each returned product.
          </p>
        </div>

        {items.map((item) => (
          <ReturnItem
            key={item.key}
            item={item}
            disabled={isBusy}
            onChange={(field, value) =>
              handleItemChange(item.key, field, value)
            }
          />
        ))}
      </div>

      {/* General return notes */}
      <div className="space-y-1.5">
        <Label htmlFor="return-notes">
          Return notes
        </Label>

        <textarea
          id="return-notes"
          rows={3}
          maxLength={1000}
          value={notes}
          disabled={isBusy}
          placeholder="Any additional information about this return..."
          onChange={(event) =>
            setNotes(event.target.value)
          }
          className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50"
        />
      </div>

      {/* Return summary */}
      <div className="space-y-3 rounded-card border border-border bg-muted/40 p-4">
        <h3 className="text-sm font-semibold">
          Return Summary
        </h3>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            Total items
          </span>

          <span className="font-medium tabular-nums">
            {summary.totalQuantity}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            Items to restock
          </span>

          <span className="font-medium tabular-nums text-success">
            {summary.restockQuantity}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            Unsellable items
          </span>

          <span className="font-medium tabular-nums text-warning">
            {summary.unsellableQuantity}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="text-sm font-semibold">
            Total Return Value
          </span>

          <span className="text-xl font-semibold tabular-nums text-primary">
            {formatCurrency(summary.totalAmount)}
          </span>
        </div>
      </div>

      {/* Approval and settlement requirements */}
      <div className="flex items-start gap-2 rounded-control bg-info-light p-3 text-xs leading-relaxed text-info">
        <Info className="mt-0.5 size-4 shrink-0" />

        <div>
          <p className="font-semibold">
            Owner approval required
          </p>

          <p className="mt-1">
            Stock and financial records will only be updated
            after this return has been approved.
          </p>

          {sale.paymentMethod === "credit" && (
            <p className="mt-2">
              For credit sales, the approved return value will
              first be applied against the outstanding customer
              debt. Any remaining refundable amount must be
              determined during approval.
            </p>
          )}
        </div>
      </div>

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
          loadingText="Submitting..."
          disabled={isBusy || selectedItems.length === 0}
        >
          <RotateCcw className="size-4" />
          Submit Return Request
        </Button>
      </DialogFooter>
    </form>
  );
}

// Provide the return workflow inside a reusable dialog.
function ReturnFormDialog({
  open,
  onOpenChange,
  sales = [],
  salesLoading = false,
  initialSale = null,
  loading = false,
  onSearchSales,
  onGetSaleDetails,
  onSubmit,
}) {
  const [submitting, setSubmitting] = useState(false);

  const isBusy = loading || submitting;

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
        size="2xl"
        showCloseButton={!isBusy}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="size-5 text-primary" />
            Record Return
          </DialogTitle>

          <DialogDescription>
            Select the original sale and submit returned products
            for approval.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ReturnForm
            key={initialSale?.id ?? "new-return"}
            sales={sales}
            salesLoading={salesLoading}
            initialSale={initialSale}
            loading={loading}
            onSearchSales={onSearchSales}
            onGetSaleDetails={onGetSaleDetails}
            onSubmit={onSubmit}
            onSubmittingChange={setSubmitting}
            onClose={() => onOpenChange?.(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export { ReturnFormDialog };