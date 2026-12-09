import { useState } from "react";
import { Package, Plus, Pencil } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { PERMISSIONS } from "../../config/permissions";

import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

// Initialize form values for new and existing products.
function getInitialValues(product, showCosts) {
  return {
    name: product?.name ?? "",
    brand: product?.brand ?? "",
    category: product?.category ?? "",
    sku: product?.sku ?? "",
    barcode: product?.barcode ?? "",
    costPrice: showCosts ? product?.costPrice ?? "" : "",
    sellingPrice: product?.sellingPrice ?? "",
    stockQuantity: product?.stockQuantity ?? "0",
    lowStockThreshold: product?.lowStockThreshold ?? "5",
  };
}

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

// Create or update a product in the catalogue.
function ProductForm({
  product,
  onSubmit,
  onCancel,
  showCosts,
  showProfit,
  loading = false,
}) {
  const isEditing = Boolean(product);

  const [values, setValues] = useState(
    () => getInitialValues(product, showCosts)
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isBusy = loading || submitting;

  const costPrice = Number(values.costPrice);
  const sellingPrice = Number(values.sellingPrice);

  const hasSellingPrice =
    String(values.sellingPrice).trim() !== "" &&
    Number.isFinite(sellingPrice) &&
    Math.round(sellingPrice * 100) >= 1;

  const hasCostPrice =
    showCosts &&
    String(values.costPrice).trim() !== "" &&
    Number.isFinite(costPrice) &&
    costPrice >= 0;

  const hasPricing = showProfit && hasCostPrice && hasSellingPrice;
  const unitProfit = hasPricing ? sellingPrice - costPrice : 0;
  const profitMargin = hasPricing ? (unitProfit / sellingPrice) * 100 : 0;

  function updateField(field, value) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  }

  // Validate product information before passing it to the parent.
  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy || !onSubmit) return;

    if (!values.name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (!hasSellingPrice || (showCosts && !hasCostPrice)) {
      setError(showCosts ? "Enter valid cost and selling prices." : "Enter a valid selling price.");
      return;
    }

    const stockQuantity = Number(values.stockQuantity);
    const lowStockThreshold = Number(values.lowStockThreshold);

    if (
      !isEditing &&
      (
        values.stockQuantity === "" ||
        !Number.isInteger(stockQuantity) ||
        stockQuantity < 0
      )
    ) {
      setError("Initial stock must be a non-negative whole number.");
      return;
    }

    if (
      values.lowStockThreshold === "" ||
      !Number.isInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      setError("Low stock threshold must be a non-negative whole number.");
      return;
    }

    const payload = {
      name: values.name.trim(),
      brand: values.brand.trim(),
      category: values.category.trim(),
      sku: values.sku.trim(),
      barcode: values.barcode.trim(),
      ...(showCosts ? { costPrice: Math.round(costPrice * 100) / 100 } : {}),
      sellingPrice: Math.round(sellingPrice * 100) / 100,
      lowStockThreshold,
    };

    // Existing stock must be changed through stock adjustments.
    if (!isEditing) {
      payload.stockQuantity = stockQuantity;
    }

    setSubmitting(true);
    setError("");

    try {
      await onSubmit(payload);
      onCancel();
    } catch (err) {
      setError(
        err?.message ||
          "Unable to save this product. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={isBusy} className="space-y-6">
        {/* Product information */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-foreground">
            Product information
          </h3>

          <div className="space-y-1.5">
            <Label htmlFor="product-name" required>
              Product name
            </Label>

            <Input
              id="product-name"
              value={values.name}
              placeholder="Enter product name"
              required
              onChange={(event) =>
                updateField("name", event.target.value)
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="product-brand">Brand</Label>

              <Input
                id="product-brand"
                value={values.brand}
                placeholder="Enter brand"
                onChange={(event) =>
                  updateField("brand", event.target.value)
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-category">Category</Label>

              <Input
                id="product-category"
                value={values.category}
                placeholder="Enter category"
                onChange={(event) =>
                  updateField("category", event.target.value)
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-sku">SKU</Label>

              <Input
                id="product-sku"
                value={values.sku}
                placeholder="Optional product code"
                onChange={(event) =>
                  updateField("sku", event.target.value)
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-barcode">Barcode</Label>

              <Input
                id="product-barcode"
                value={values.barcode}
                placeholder="Optional barcode"
                onChange={(event) =>
                  updateField("barcode", event.target.value)
                }
              />
            </div>
          </div>
        </section>

        {/* Product pricing */}
        <section className="space-y-4 border-t border-border pt-5">
          <h3 className="text-sm font-semibold text-foreground">
            Pricing
          </h3>

          <div className={`grid gap-4 ${showCosts ? "sm:grid-cols-2" : ""}`}>
            {showCosts && (
              <div className="space-y-1.5">
                <Label htmlFor="product-cost" required>
                  Cost price (GH₵)
                </Label>

                <Input
                  id="product-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={values.costPrice}
                  placeholder="0.00"
                  required
                  onChange={(event) =>
                    updateField("costPrice", event.target.value)
                  }
                />

                <p className="text-xs text-muted-foreground">
                  Purchase cost per unit.
                </p>
              </div>

            )}

            <div className="space-y-1.5">
              <Label htmlFor="product-price" required>
                Selling price (GH₵)
              </Label>

              <Input
                id="product-price"
                type="number"
                min="0.01"
                step="0.01"
                value={values.sellingPrice}
                placeholder="0.00"
                required
                onChange={(event) =>
                  updateField("sellingPrice", event.target.value)
                }
              />

              <p className="text-xs text-muted-foreground">
                Customer price per unit.
              </p>
            </div>
          </div>

          {/* Calculate expected gross profit from entered prices */}
          {hasPricing && (
            <div
              className={`grid animate-fade-in grid-cols-2 gap-4 rounded-control p-4 ${
                unitProfit < 0
                  ? "bg-destructive-light"
                  : "bg-primary-light"
              }`}
            >
              <div>
                <p className="text-xs text-muted-foreground">
                  Gross profit per unit
                </p>

                <p
                  className={`mt-1 text-lg font-semibold tabular-nums ${
                    unitProfit < 0
                      ? "text-destructive"
                      : "text-primary"
                  }`}
                >
                  {currencyFormatter.format(unitProfit)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Gross profit margin
                </p>

                <p
                  className={`mt-1 text-lg font-semibold tabular-nums ${
                    unitProfit < 0
                      ? "text-destructive"
                      : "text-primary"
                  }`}
                >
                  {profitMargin.toFixed(1)}%
                </p>
              </div>

              {unitProfit < 0 && (
                <p className="col-span-2 text-xs text-destructive">
                  The selling price is below the cost price.
                  Selling this product will result in a loss.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Inventory configuration */}
        <section className="space-y-4 border-t border-border pt-5">
          <h3 className="text-sm font-semibold text-foreground">
            Inventory
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            {!isEditing && (
              <div className="space-y-1.5">
                <Label htmlFor="product-stock" required>
                  Initial stock
                </Label>

                <Input
                  id="product-stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={values.stockQuantity}
                  onChange={(event) =>
                    updateField("stockQuantity", event.target.value)
                  }
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="product-threshold" required>
                Low stock threshold
              </Label>

              <Input
                id="product-threshold"
                type="number"
                min="0"
                step="1"
                required
                value={values.lowStockThreshold}
                onChange={(event) =>
                  updateField(
                    "lowStockThreshold",
                    event.target.value
                  )
                }
              />

              <p className="text-xs text-muted-foreground">
                Flag this product when stock reaches this quantity.
              </p>
            </div>
          </div>

          {isEditing && (
            <div className="flex items-center gap-3 rounded-control bg-muted p-3">
              <Package className="size-5 shrink-0 text-muted-foreground" />

              <div>
                <p className="text-sm font-medium">
                  Current stock: {product.stockQuantity ?? "—"}
                </p>

                <p className="text-xs text-muted-foreground">
                  Use stock adjustments to update inventory quantities.
                </p>
              </div>
            </div>
          )}
        </section>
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
          loadingText="Saving..."
          disabled={isBusy || !onSubmit}
        >
          {isEditing ? (
            <Pencil className="size-4" />
          ) : (
            <Plus className="size-4" />
          )}

          {isEditing ? "Save Changes" : "Add Product"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// Manage the product dialog and its form lifecycle.
function ProductFormDialog({
  open,
  onOpenChange,
  product = null,
  showCosts: allowCosts = true,
  onSubmit,
  loading = false,
}) {
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_PRODUCTS);
  const showCosts = allowCosts && hasPermission(PERMISSIONS.VIEW_COSTS);
  const showProfit = showCosts && hasPermission(PERMISSIONS.VIEW_PROFIT);
  const [saving, setSaving] = useState(false);
  const isEditing = Boolean(product);
  const isBusy = loading || saving;

  function handleOpenChange(nextOpen) {
    if (!isBusy) {
      onOpenChange?.(nextOpen);
    }
  }

  async function handleSubmit(payload) {
    if (!canManage) throw new Error("You do not have permission to manage products.");
    const permittedPayload = { ...payload };
    if (!showCosts) delete permittedPayload.costPrice;
    setSaving(true);

    try {
      await onSubmit(permittedPayload, product?.id);
    } finally {
      setSaving(false);
    }
  }

  if (!canManage) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      disablePointerDismissal={isBusy}
    >
      <DialogContent
        size="2xl"
        showCloseButton={!isBusy}
      >
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Product" : "Add Product"}
          </DialogTitle>

          <DialogDescription>
            {isEditing
              ? "Update product information and pricing."
              : "Add a new product to your inventory."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <ProductForm
            key={`${product?.id ?? "new-product"}:${showCosts}:${showProfit}`}
            product={product}
            showCosts={showCosts}
            showProfit={showProfit}
            loading={isBusy}
            onSubmit={onSubmit ? handleSubmit : undefined}
            onCancel={() => onOpenChange?.(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export { ProductFormDialog };