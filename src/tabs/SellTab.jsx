import { useMemo, useState, useRef } from "react";
import {
  Package,
  Plus,
  ScanBarcode,
  ShoppingCart,
} from "lucide-react";

import { cn } from "../lib/util";

import { PageHeader } from "../components/common/PageHeader";
import { SearchBar } from "../components/common/SearchBar";

import { CartPanel } from "../components/sales/CartPanel";
import { ReceiptDialog } from "../components/sales/ReceiptDialog";
import { showSaleToast } from "../components/sales/SaleToast";

import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { Input } from "../components/ui/Input";
import { Skeleton } from "../components/ui/Skeleton";
import { toast } from "../components/ui/Toast";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value));
}

// Determine whether a product can be added to a sale.
function isAvailable(product) {
  return (
    product.status !== "archived" &&
    product.stockQuantity != null &&
    Number.isSafeInteger(Number(product.stockQuantity)) &&
    Number(product.stockQuantity) > 0 &&
    product.sellingPrice != null &&
    Number.isFinite(Number(product.sellingPrice)) &&
    Number(product.sellingPrice) >= 0.01
  );
}

// Display a selectable product in the sales catalogue.
function ProductTile({
  product,
  cartQuantity = 0,
  onAdd,
  disabled = false,
}) {
  const stock = Number(product.stockQuantity);
  const available = isAvailable(product);
  const remaining = available
    ? Math.max(0, stock - cartQuantity)
    : 0;

  const lowStock =
    available &&
    stock <= Number(product.lowStockThreshold ?? 5);

  const canAdd = available && remaining > 0 && !disabled;

  return (
    <button
      type="button"
      disabled={!canAdd}
      onClick={() => onAdd(product)}
      aria-label={`Add ${product.name} to cart`}
      className={cn(
        "group relative flex min-h-44 flex-col rounded-card",
        "border border-border bg-surface p-4 text-left",
        "transition-all duration-200 ease-smooth",
        "enabled:hover:-translate-y-0.5",
        "enabled:hover:border-primary/50",
        "enabled:hover:shadow-card",
        "enabled:active:scale-[0.98]",
        "disabled:opacity-60",
        cartQuantity > 0 && "border-primary/40"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex size-11 items-center justify-center rounded-control bg-primary-light text-primary">
          <Package
            className="size-5"
            strokeWidth={1.8}
          />
        </div>

        {cartQuantity > 0 && (
          <span className="rounded-full bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
            {cartQuantity} in cart
          </span>
        )}
      </div>

      <div className="mt-3 flex-1">
        <p className="line-clamp-2 text-sm font-semibold text-foreground">
          {product.name}
        </p>

        {product.brand && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {product.brand}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold tabular-nums text-primary">
            {product.sellingPrice != null &&
            Number.isFinite(Number(product.sellingPrice))
              ? formatCurrency(product.sellingPrice)
              : "—"}
          </p>

          <div className="mt-1">
            {!available ? (
              <Badge
                variant="neutral"
                size="sm"
              >
                {product.stockQuantity != null && stock === 0
                  ? "Out of stock"
                  : "Unavailable"}
              </Badge>
            ) : remaining === 0 ? (
              <Badge
                variant="neutral"
                size="sm"
              >
                All stock in cart
              </Badge>
            ) : (
              <span
                className={cn(
                  "text-xs",
                  lowStock
                    ? "text-warning"
                    : "text-muted-foreground"
                )}
              >
                {remaining} available
              </span>
            )}
          </div>
        </div>

        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center",
            "rounded-control bg-primary-light text-primary",
            "transition-colors duration-200",
            "group-enabled:group-hover:bg-primary",
            "group-enabled:group-hover:text-primary-foreground"
          )}
        >
          <Plus className="size-4" />
        </div>
      </div>
    </button>
  );
}

// Manage the product selection and checkout experience.
function SellTab({
  products,
  customers = [],
  business,
  minimumReceiptValue = 0,
  loading = false,
  allowCredit = true,
  onCompleteSale,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [barcode, setBarcode] = useState("");
  const [barcodeMode, setBarcodeMode] = useState(false);

  const [cart, setCart] = useState([]);
  const [checkingOut, setCheckingOut] = useState(false);

  const [selectedSale, setSelectedSale] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const barcodeInputRef = useRef(null);
  const checkoutLock = useRef(false);

  const productList = useMemo(
    () => products ?? [],
    [products]
  );

  const isBusy = loading || checkingOut;

  // Index current products for efficient cart and barcode lookups.
  const productMap = useMemo(
    () =>
      new Map(
        productList.map((product) => [
          product.id,
          product,
        ])
      ),
    [productList]
  );

  const activeProducts = useMemo(
    () =>
      productList.filter(
        (product) => product.status !== "archived"
      ),
    [productList]
  );

  // Derive categories from available catalogue data.
  const categories = useMemo(() => {
    const names = [
      ...new Set(
        activeProducts
          .map((product) => product.category?.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    return [
      { value: "all", label: "All Products" },
      ...names.map((name) => ({
        value: `category:${name}`,
        label: name,
      })),
    ];
  }, [activeProducts]);

  // Search products by name, brand, category, SKU or barcode.
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return activeProducts
      .filter((product) => {
        const matchesCategory =
          category === "all" ||
          `category:${product.category?.trim()}` === category;

        const matchesSearch =
          !query ||
          [
            product.name,
            product.brand,
            product.category,
            product.sku,
            product.barcode,
          ].some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(query)
          );

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        const availabilityDifference =
          Number(isAvailable(b)) -
          Number(isAvailable(a));

        return (
          availabilityDifference ||
          String(a.name ?? "").localeCompare(
            String(b.name ?? "")
          )
        );
      });
  }, [activeProducts, search, category]);

  const cartQuantities = useMemo(
    () =>
      new Map(
        cart.map((item) => [
          item.productId,
          item.quantity,
        ])
      ),
    [cart]
  );

  // Keep cart availability and prices synchronized with the catalogue.
  const cartItems = useMemo(
    () =>
      cart.map((item) => {
        const product = productMap.get(item.productId);

        return {
          ...item,
          name: product?.name ?? item.name,
          sellingPrice:
            product?.sellingPrice ?? item.sellingPrice,
          stockQuantity:
            product && product.status !== "archived"
              ? product.stockQuantity
              : 0,
        };
      }),
    [cart, productMap]
  );

  const totalQuantity = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // Add a product without exceeding available inventory.
  function handleAddProduct(product) {
    if (isBusy || checkoutLock.current) return;

    if (!isAvailable(product)) {
      toast.error("This product is unavailable for sale.");
      return;
    }

    const currentQuantity =
      cartQuantities.get(product.id) ?? 0;

    if (currentQuantity >= Number(product.stockQuantity)) {
      toast.error("All available stock is already in the cart.");
      return;
    }

    setCart((previous) => {
      const existing = previous.find(
        (item) => item.productId === product.id
      );

      if (existing) {
        if (
          existing.quantity >= Number(product.stockQuantity)
        ) {
          return previous;
        }

        return previous.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [
        ...previous,
        {
          productId: product.id,
          name: product.name,
          sellingPrice: Number(product.sellingPrice),
          quantity: 1,
        },
      ];
    });
  }

  function handleQuantityChange(productId, quantity) {
    if (isBusy || checkoutLock.current) return;

    const product = productMap.get(productId);

    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    ) {
      return;
    }

    setCart((previous) => {
      const existing = previous.find(
        (item) => item.productId === productId
      );

      if (!existing) return previous;

      // Allow reductions even when available stock has changed.
      if (
        quantity > existing.quantity &&
        (
          !product ||
          !isAvailable(product) ||
          quantity > Number(product.stockQuantity)
        )
      ) {
        return previous;
      }

      return previous.map((item) =>
        item.productId === productId
          ? { ...item, quantity }
          : item
      );
    });
  }

  function handleRemoveProduct(productId) {
    if (isBusy || checkoutLock.current) return;

    setCart((previous) =>
      previous.filter(
        (item) => item.productId !== productId
      )
    );
  }

  function handleClearCart() {
    if (isBusy || checkoutLock.current) {
      throw new Error("A sale is currently being processed.");
    }

    setCart([]);
  }

  // Support barcode scanners that operate as keyboard input devices.
  function handleBarcodeSubmit(event) {
    event.preventDefault();

    if (isBusy || checkoutLock.current) return;

    const code = barcode.trim();

    if (!code) return;

    const matches = activeProducts.filter(
      (product) =>
        String(product.barcode ?? "").trim() === code
    );

    if (matches.length === 0) {
      toast.error("No product found for this barcode.");
    } else if (matches.length > 1) {
      toast.error("Multiple products have this barcode.");
    } else {
      handleAddProduct(matches[0]);
    }

    setBarcode("");
    barcodeInputRef.current?.focus();
  }

  function handleViewReceipt(sale) {
    setSelectedSale(sale);
    setReceiptOpen(true);
  }

  // Submit the transaction and clear the cart only after success.
  async function handleCheckout(payload) {
    if (checkoutLock.current) {
      throw new Error("A sale is already being processed.");
    }

    if (!onCompleteSale) {
      throw new Error("Sales storage is not connected yet.");
    }

    checkoutLock.current = true;
    setCheckingOut(true);

    let completedSale;

    try {
      completedSale = await onCompleteSale(payload);

      if (!completedSale?.id) {
        throw new Error(
          "The sale could not be confirmed. Check your sales history before retrying."
        );
      }

      setCart([]);
      setSearch("");
      setBarcode("");
    } finally {
      checkoutLock.current = false;
      setCheckingOut(false);
    }

    // Notification failures must not invalidate a completed sale.
    try {
      showSaleToast({
        sale: completedSale,
        minimumReceiptValue,
        onViewReceipt: handleViewReceipt,
      });
    } catch (error) {
      console.error(
        "Unable to display sale confirmation:",
        error
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Record Sale"
        description="Select products and complete customer transactions."
        actions={
          <Button
            variant={barcodeMode ? "default" : "outline"}
            disabled={isBusy}
            aria-pressed={barcodeMode}
            onClick={() => {
              setBarcodeMode((previous) => !previous);
              setBarcode("");
            }}
          >
            <ScanBarcode className="size-4" />
            Scan Barcode
          </Button>
        }
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Product selection workspace */}
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Products</CardTitle>

            <CardDescription>
              Select an item to add it to the current sale.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Barcode entry */}
            {barcodeMode && (
              <form
                onSubmit={handleBarcodeSubmit}
                className="animate-slide-up rounded-card border border-primary/20 bg-primary-light p-4"
              >
                <label
                  htmlFor="sale-barcode"
                  className="mb-2 block text-sm font-medium text-primary"
                >
                  Scan or enter a barcode
                </label>

                <div className="flex items-center gap-2">
                  <Input
                    ref={barcodeInputRef}
                    id="sale-barcode"
                    value={barcode}
                    autoFocus
                    autoComplete="off"
                    disabled={isBusy}
                    placeholder="Scan barcode..."
                    onChange={(event) =>
                      setBarcode(event.target.value)
                    }
                  />

                  <Button
                    type="submit"
                    disabled={isBusy || !barcode.trim()}
                  >
                    Add
                  </Button>
                </div>

                <p className="mt-2 text-xs text-primary">
                  Use a barcode scanner or enter the code manually.
                </p>
              </form>
            )}

            {/* Product search */}
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by name, SKU or barcode..."
              ariaLabel="Search products for sale"
              className="w-full sm:max-w-none"
              disabled={isBusy}
            />

            {/* Category navigation */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {categories.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  disabled={isBusy}
                  aria-pressed={category === item.value}
                  onClick={() => setCategory(item.value)}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full",
                    "border px-4 py-2 text-xs font-medium",
                    "transition-colors duration-200",
                    category === item.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground hover:bg-muted"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {!loading && Array.isArray(products) && (
              <p className="text-xs text-muted-foreground">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1
                  ? "product"
                  : "products"}
              </p>
            )}

            {/* Product catalogue */}
            {loading ? (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-4">
                {Array.from({ length: 8 }, (_, index) => (
                  <Skeleton
                    key={index}
                    className="h-44 rounded-card"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title={
                  search || category !== "all"
                    ? "No matching products"
                    : "No products available"
                }
                description={
                  search || category !== "all"
                    ? "Try another search or select a different category."
                    : "Add products to your inventory before recording sales."
                }
                action={
                  search || category !== "all" ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearch("");
                        setCategory("all");
                      }}
                    >
                      Clear Filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductTile
                    key={product.id}
                    product={product}
                    cartQuantity={
                      cartQuantities.get(product.id) ?? 0
                    }
                    onAdd={handleAddProduct}
                    disabled={isBusy}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Checkout workspace */}
        <aside
          id="sale-cart"
          className="min-w-0 scroll-mt-24 xl:sticky xl:top-24"
        >
          <CartPanel
            items={cartItems}
            customers={customers}
            allowCredit={allowCredit}
            loading={isBusy}
            onQuantityChange={handleQuantityChange}
            onRemove={handleRemoveProduct}
            onClear={handleClearCart}
            onCheckout={handleCheckout}
          />
        </aside>
      </div>

      {/* Quick cart access on smaller screens */}
      {totalQuantity > 0 && (
        <div className="fixed bottom-24 right-4 z-30 xl:hidden">
          <Button
            size="lg"
            className="rounded-full shadow-dropdown"
            onClick={() =>
              document
                .getElementById("sale-cart")
                ?.scrollIntoView({
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                  ).matches
                    ? "auto"
                    : "smooth",
                  block: "start",
                })
            }
          >
            <ShoppingCart className="size-5" />
            View Cart ({totalQuantity})
          </Button>
        </div>
      )}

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

export { SellTab };