import { useState } from "react";
import { Package, ArrowRight, AlertTriangle } from "lucide-react";
import { cn } from "../../lib/util";
import { useAuth } from "../../context/AuthContext";
import { PERMISSIONS } from "../../config/permissions";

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

const adjustmentTypes = [
  { value: "increase", label: "Add stock" },
  { value: "decrease", label: "Remove stock" },
  { value: "correction", label: "Correct stock count" },
];

const adjustmentReasons = {
  increase: [
    { value: "restock", label: "New stock received" },
    { value: "other", label: "Other" },
  ],
  decrease: [
    { value: "damaged", label: "Damaged stock" },
    { value: "expired", label: "Expired stock" },
    { value: "missing", label: "Missing stock" },
    { value: "supplier_return", label: "Returned to supplier" },
    { value: "other", label: "Other" },
  ],
  correction: [
    { value: "stock_count", label: "Physical stock count" },
    { value: "data_correction", label: "Incorrect stock record" },
    { value: "other", label: "Other" },
  ],
};

// Calculate the resulting stock quantity for an adjustment.
function calculateStock(currentStock, type, quantity) {
  switch (type) {
    case "increase":
      return currentStock + quantity;

    case "decrease":
      return currentStock - quantity;

    case "correction":
      return quantity;

    default:
      return currentStock;
  }
}

// Capture and validate inventory adjustments.
function StockAdjustmentForm({
  product,
  onSubmit,
  onCancel,
  loading = false,
}) {
  const [type, setType] = useState("increase");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isBusy = loading || submitting;

  const currentStock = Number(product.stockQuantity);
  const adjustmentQuantity = Number(quantity);

  const validCurrentStock =
    product.stockQuantity != null &&
    Number.isSafeInteger(currentStock) &&
    currentStock >= 0;

  const validQuantity =
    quantity.trim() !== "" &&
    Number.isSafeInteger(adjustmentQuantity) &&
    adjustmentQuantity >= (type === "correction" ? 0 : 1);

  const newStock =
    validCurrentStock && validQuantity
      ? calculateStock(currentStock, type, adjustmentQuantity)
      : currentStock;

  const stockChange = newStock - currentStock;

  const invalidStock =
    !validCurrentStock ||
    !Number.isSafeInteger(newStock) ||
    newStock < 0;

  const canSubmit =
    validQuantity &&
    !invalidStock &&
    stockChange !== 0 &&
    Boolean(adjustmentReasons[type]?.some((option) => option.value === reason)) &&
    (reason !== "other" || Boolean(notes.trim()));

  function handleTypeChange(nextType) {
    setType(nextType);
    setQuantity("");
    setReason("");
    setError("");
  }

  // Submit the adjustment details for transactional processing.
  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy || !onSubmit) return;

    if (!canSubmit) {
      setError("Enter a valid stock adjustment and reason.");
      return;
    }

    const payload = {
      productId: product.id,
      type,
      reason,
      quantity: adjustmentQuantity,
      previousStock: currentStock,
      newStock,
      stockChange,
      notes: notes.trim(),
    };

    setSubmitting(true);
    setError("");

    try {
      await onSubmit(payload);
      onCancel();
    } catch (err) {
      setError(
        err?.message ||
          "Unable to adjust stock. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={isBusy} className="space-y-5">
        {/* Selected product */}
        <div className="flex items-center gap-3 rounded-card border border-border bg-muted/40 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-light text-primary">
            <Package className="size-5" strokeWidth={1.8} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground">
              {product.name}
            </p>

            {product.brand && (
              <p className="text-xs text-muted-foreground">
                {product.brand}
              </p>
            )}
          </div>

          <div className="text-right">
            <p className="text-xs text-muted-foreground">
              Current stock
            </p>

            <p className="text-lg font-semibold tabular-nums">
              {validCurrentStock ? currentStock : "—"}
            </p>
          </div>
        </div>

        {/* Adjustment type */}
        <div className="space-y-1.5">
          <Label htmlFor="adjustment-type" required>
            Adjustment type
          </Label>

          <Select
            id="adjustment-type"
            value={type}
            options={adjustmentTypes}
            onChange={(event) =>
              handleTypeChange(event.target.value)
            }
          />
        </div>

        {/* Adjustment quantity */}
        <div className="space-y-1.5">
          <Label htmlFor="adjustment-quantity" required>
            {type === "correction"
              ? "Actual stock quantity"
              : "Quantity"}
          </Label>

          <Input
            id="adjustment-quantity"
            type="number"
            min={type === "correction" ? 0 : 1}
            step="1"
            value={quantity}
            placeholder="Enter quantity"
            required
            aria-invalid={invalidStock}
            onChange={(event) => {
              setQuantity(event.target.value);
              setError("");
            }}
          />

          <p className="text-xs text-muted-foreground">
            {type === "correction"
              ? "Enter the actual quantity counted in stock."
              : "Enter the number of units to add or remove."}
          </p>
        </div>

        {/* Adjustment reason */}
        <div className="space-y-1.5">
          <Label htmlFor="adjustment-reason" required>
            Reason
          </Label>

          <Select
            id="adjustment-reason"
            value={reason}
            placeholder="Select a reason"
            options={adjustmentReasons[type]}
            required
            onChange={(event) => {
              setReason(event.target.value);
              setError("");
            }}
          />
        </div>

        {/* Supporting audit information */}
        <div className="space-y-1.5">
          <Label
            htmlFor="adjustment-notes"
            required={reason === "other"}
          >
            Notes
          </Label>

          <textarea
            id="adjustment-notes"
            rows={3}
            value={notes}
            required={reason === "other"}
            placeholder="Add any relevant details..."
            onChange={(event) => {
              setNotes(event.target.value);
              setError("");
            }}
            className={cn(
              "w-full resize-y rounded-control",
              "border border-input bg-surface px-3 py-2",
              "text-sm text-foreground",
              "placeholder:text-muted-foreground",
              "transition-colors duration-200",
              "focus-visible:outline-none",
              "focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:opacity-50"
            )}
          />
        </div>

        {/* Preview the resulting inventory balance */}
        {validCurrentStock && validQuantity && (
          <div
            className={cn(
              "animate-fade-in rounded-card p-4",
              invalidStock
                ? "bg-destructive-light"
                : "bg-primary-light"
            )}
          >
            <p className="mb-3 text-xs font-medium text-muted-foreground">
              Stock adjustment preview
            </p>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Before
                </p>

                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {currentStock}
                </p>
              </div>

              <ArrowRight className="size-5 text-muted-foreground" />

              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  After
                </p>

                <p
                  className={cn(
                    "mt-1 text-xl font-semibold tabular-nums",
                    invalidStock
                      ? "text-destructive"
                      : "text-primary"
                  )}
                >
                  {newStock}
                </p>
              </div>
            </div>

            <div className="mt-3 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">
                Net change:{" "}
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    stockChange > 0
                      ? "text-success"
                      : stockChange < 0
                        ? "text-destructive"
                        : "text-muted-foreground"
                  )}
                >
                  {stockChange > 0 ? "+" : ""}
                  {stockChange} units
                </span>
              </p>
            </div>
          </div>
        )}

        {invalidStock && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control bg-destructive-light p-3 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />

            <p>
              {!validCurrentStock
                ? "The current stock quantity is unavailable or invalid."
                : "The adjustment would result in an invalid stock balance."}
            </p>
          </div>
        )}

        {validQuantity && !invalidStock && stockChange === 0 && (
          <p className="text-xs text-muted-foreground">
            This adjustment would not change the current stock.
          </p>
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

      <DialogFooter>
        <Button
          variant="outline"
          disabled={isBusy}
          onClick={onCancel}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          loading={isBusy}
          loadingText="Updating stock..."
          disabled={isBusy || !canSubmit || !onSubmit}
        >
          Adjust Stock
        </Button>
      </DialogFooter>
    </form>
  );
}

// Manage the stock adjustment dialog lifecycle.
function StockAdjustmentDialog({
  open,
  onOpenChange,
  product,
  onSubmit,
  loading = false,
}) {
  const { hasPermission } = useAuth();
  const canAdjustStock = hasPermission(PERMISSIONS.ADJUST_STOCK);
  const [saving, setSaving] = useState(false);
  const isBusy = loading || saving;

  async function handleSubmit(payload) {
    if (!canAdjustStock || !product || product.status === "archived") {
      throw new Error("You cannot adjust stock for this product.");
    }

    setSaving(true);

    try {
      await onSubmit(payload);
    } finally {
      setSaving(false);
    }
  }

  if (!canAdjustStock || !product || product.status === "archived") return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isBusy) {
          onOpenChange?.(nextOpen);
        }
      }}
      disablePointerDismissal={isBusy}
    >
      <DialogContent
        size="lg"
        showCloseButton={!isBusy}
      >
        <DialogHeader>
          <DialogTitle>Adjust Stock</DialogTitle>

          <DialogDescription>
            Update inventory quantities and record the reason
            for the adjustment.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <StockAdjustmentForm
            key={product.id}
            product={product}
            loading={isBusy}
            onSubmit={onSubmit ? handleSubmit : undefined}
            onCancel={() => onOpenChange?.(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export { StockAdjustmentDialog };