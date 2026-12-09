import { useMemo, useState } from "react";
import {
  Package,
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  ArrowLeftRight,
  AlertTriangle,
  PackageX,
  Wallet,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { PERMISSIONS } from "../config/permissions";

import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SearchBar } from "../components/common/SearchBar";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

import { ProductFormDialog } from "../components/products/ProductFormDialog";
import { StockAdjustmentDialog } from "../components/products/StockAdjustmentDialog";

import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Select } from "../components/ui/Select";
import { EmptyState } from "../components/ui/EmptyState";
import { toast } from "../components/ui/Toast";

import {
  StatCardSkeleton,
  TableSkeleton,
} from "../components/ui/Skeleton";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "../components/ui/Table";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  minimumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-GH");

const stockFilters = [
  { value: "all", label: "All stock levels" },
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
];

const statusFilters = [
  { value: "active", label: "Active products" },
  { value: "archived", label: "Archived products" },
  { value: "all", label: "All products" },
];

function formatCurrency(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return currencyFormatter.format(Number(value));
}

function formatNumber(value) {
  return value == null
    ? "—"
    : numberFormatter.format(value);
}

// Determine stock availability using the product's threshold.
function getStockStatus(product) {
  const quantity = Number(product.stockQuantity);
  const threshold = Number(product.lowStockThreshold ?? 5);

  if (
    product.stockQuantity == null ||
    !Number.isFinite(quantity) ||
    quantity < 0
  ) {
    return "unknown";
  }

  if (quantity === 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";

  return "in_stock";
}

function isArchived(product) {
  return product.status === "archived";
}

// Display stock availability using semantic badges.
function StockStatus({ product }) {
  const status = getStockStatus(product);

  const config = {
    in_stock: {
      label: "In stock",
      variant: "success",
    },
    low_stock: {
      label: "Low stock",
      variant: "warning",
    },
    out_of_stock: {
      label: "Out of stock",
      variant: "destructive",
    },
    unknown: {
      label: "Unknown",
      variant: "neutral",
    },
  }[status];

  return (
    <Badge variant={config.variant}>
      {config.label}
    </Badge>
  );
}

// Manage the product catalogue and inventory workflows.
function ProductsTab({
  products,
  loading = false,
  canManage: allowManagement = true,
  showCosts: allowCosts = true,
  onCreateProduct,
  onUpdateProduct,
  onAdjustStock,
  onArchiveProduct,
  onRestoreProduct,
}) {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.VIEW_PRODUCTS);
  const canManage = canView && allowManagement && hasPermission(PERMISSIONS.MANAGE_PRODUCTS);
  const canAdjustStock = canView && allowManagement && hasPermission(PERMISSIONS.ADJUST_STOCK);
  const showCosts = canView && allowCosts && hasPermission(PERMISSIONS.VIEW_COSTS);
  const hasActions = canManage || canAdjustStock;

  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [productDialogOpen, setProductDialogOpen] =
    useState(false);

  const [stockDialogOpen, setStockDialogOpen] =
    useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [confirmAction, setConfirmAction] = useState("archive");

  const productList = useMemo(
    () => !canView ? [] : (products ?? []).map((product) => {
      if (showCosts) return product;
      const visibleProduct = { ...product };
      delete visibleProduct.costPrice;
      return visibleProduct;
    }),
    [products, canView, showCosts]
  );

  const hasProductData = Array.isArray(products);

  // Calculate inventory statistics independently of table filters.
  const metrics = useMemo(() => {
    if (!hasProductData) return null;

    const activeProducts = productList.filter(
      (product) => !isArchived(product)
    );

    const hasCompleteValuation = showCosts && activeProducts.every(
      (product) =>
        product.costPrice != null &&
        product.stockQuantity != null &&
        Number.isFinite(Number(product.costPrice)) &&
        Number.isFinite(Number(product.stockQuantity)) &&
        Number(product.costPrice) >= 0 &&
        Number(product.stockQuantity) >= 0
    );

    return {
      totalProducts: activeProducts.length,

      lowStock: activeProducts.filter(
        (product) => getStockStatus(product) === "low_stock"
      ).length,

      outOfStock: activeProducts.filter(
        (product) => getStockStatus(product) === "out_of_stock"
      ).length,

      inventoryValue: hasCompleteValuation
        ? activeProducts.reduce(
            (total, product) =>
              total +
              Number(product.stockQuantity) *
                Number(product.costPrice),
            0
          )
        : null,
    };
  }, [productList, hasProductData, showCosts]);

  // Derive available categories from the product catalogue.
  const categoryOptions = useMemo(() => {
    const categories = [
      ...new Set(
        productList
          .map((product) => product.category?.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    return [
      { value: "all", label: "All categories" },
      ...categories.map((category) => ({
        value: `category:${category}`,
        label: category,
      })),
    ];
  }, [productList]);

  // Apply search, category, stock and archive filters.
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return productList
      .filter((product) => {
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

        const matchesCategory =
          categoryFilter === "all" ||
          `category:${product.category?.trim()}` ===
            categoryFilter;

        const matchesStock =
          stockFilter === "all" ||
          getStockStatus(product) === stockFilter;

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "archived"
            ? isArchived(product)
            : !isArchived(product));

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStock &&
          matchesStatus
        );
      })
      .sort((a, b) =>
        String(a.name ?? "").localeCompare(
          String(b.name ?? "")
        )
      );
  }, [
    productList,
    search,
    categoryFilter,
    stockFilter,
    statusFilter,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    stockFilter !== "all" ||
    categoryFilter !== "all" ||
    statusFilter !== "active";

  const columnCount =
    6 + (showCosts ? 1 : 0) + (hasActions ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setStockFilter("all");
    setCategoryFilter("all");
    setStatusFilter("active");
  }

  function handleAddProduct() {
    if (!canManage) return;
    setSelectedProduct(null);
    setProductDialogOpen(true);
  }

  function handleEditProduct(product) {
    if (!canManage) return;
    setSelectedProduct(product);
    setProductDialogOpen(true);
  }

  function handleStockAdjustment(product) {
    if (!canAdjustStock) return;
    setSelectedProduct(product);
    setStockDialogOpen(true);
  }

  function handleConfirmAction(product, action) {
    if (!canManage) return;
    setSelectedProduct(product);
    setConfirmAction(action);
    setConfirmOpen(true);
  }

  // Delegate product persistence to the application service.
  async function handleSaveProduct(payload, productId) {
    if (!canManage) throw new Error("You do not have permission to perform this action.");
    if (!showCosts) {
      // Never submit a cost change from a cost-restricted form.
      payload = { ...payload };
      delete payload.costPrice;
    }
    if (productId) {
      if (!onUpdateProduct) {
        throw new Error("Product storage is not connected yet.");
      }

      await onUpdateProduct(productId, payload);
      toast.success("Product updated successfully.");
    } else {
      if (!onCreateProduct) {
        throw new Error("Product storage is not connected yet.");
      }

      await onCreateProduct(payload);
      toast.success("Product added successfully.");
    }
  }

  async function handleSaveAdjustment(payload) {
    if (!canAdjustStock) throw new Error("You do not have permission to perform this action.");
    if (!onAdjustStock) {
      throw new Error("Inventory storage is not connected yet.");
    }

    await onAdjustStock(payload);
    toast.success("Stock adjusted successfully.");
  }

  async function handleArchiveOrRestore() {
    if (!canManage) throw new Error("You do not have permission to perform this action.");
    if (!selectedProduct) return;

    if (confirmAction === "archive") {
      if (!onArchiveProduct) {
        throw new Error("Product storage is not connected yet.");
      }

      await onArchiveProduct(selectedProduct.id);
      toast.success("Product archived successfully.");
    } else {
      if (!onRestoreProduct) {
        throw new Error("Product storage is not connected yet.");
      }

      await onRestoreProduct(selectedProduct.id);
      toast.success("Product restored successfully.");
    }
  }

  const statCards = [
    {
      id: "products",
      title: "Total Products",
      value: formatNumber(metrics?.totalProducts),
      description: "Active products in your catalogue",
      icon: Package,
      variant: "primary",
    },
    {
      id: "low-stock",
      title: "Low Stock",
      value: formatNumber(metrics?.lowStock),
      description: "Products approaching stock depletion",
      icon: AlertTriangle,
      variant: "warning",
    },
    {
      id: "out-of-stock",
      title: "Out of Stock",
      value: formatNumber(metrics?.outOfStock),
      description: "Products requiring replenishment",
      icon: PackageX,
      variant: "destructive",
    },
    ...(showCosts
      ? [
          {
            id: "inventory-value",
            title: "Inventory Value",
            value: formatCurrency(metrics?.inventoryValue),
            description: "Active stock valued at cost price",
            icon: Wallet,
            variant: "success",
          },
        ]
      : []),
  ];

  if (!canView) return null;

  return (
    <div className="space-y-6">
      {/* Page heading and primary action */}
      <PageHeader
        title="Products & Inventory"
        description={canManage ? "Manage your product catalogue, pricing and stock levels." : "View your product catalogue, selling prices and stock levels."}
        actions={
          canManage && (
            <Button onClick={handleAddProduct}>
              <Plus className="size-4" />
              Add Product
            </Button>
          )
        }
      />

      {/* Inventory statistics */}
      <section
        aria-label="Inventory statistics"
        className={
          showCosts
            ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        }
      >
        {statCards.map(({ id, ...stat }) =>
          loading ? (
            <StatCardSkeleton key={id} />
          ) : (
            <StatCard key={id} {...stat} />
          )
        )}
      </section>

      {/* Product catalogue */}
      <Card>
        <CardHeader>
          <CardTitle>Product Catalogue</CardTitle>

          <CardDescription>
            {canManage ? "View and manage products in your inventory." : "View products in your inventory."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Search and filtering controls */}
          <div className="flex flex-wrap items-center gap-3">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search products..."
              ariaLabel="Search products"
              disabled={loading}
            />

            <Select
              value={categoryFilter}
              options={categoryOptions}
              aria-label="Filter by category"
              containerClassName="w-full sm:w-44"
              disabled={loading}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
            />

            <Select
              value={stockFilter}
              options={stockFilters}
              aria-label="Filter by stock level"
              containerClassName="w-full sm:w-44"
              disabled={loading}
              onChange={(event) =>
                setStockFilter(event.target.value)
              }
            />

            <Select
              value={statusFilter}
              options={statusFilters}
              aria-label="Filter by product status"
              containerClassName="w-full sm:w-44"
              disabled={loading}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            />

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
              >
                Clear Filters
              </Button>
            )}
          </div>

          {/* Product count */}
          {!loading && hasProductData && (
            <p className="text-xs text-muted-foreground">
              Showing {filteredProducts.length} of{" "}
              {productList.length} products
            </p>
          )}

          {/* Product table and empty states */}
          {loading ? (
            <TableSkeleton
              rows={6}
              columns={columnCount}
            />
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={Package}
              title={
                hasFilters
                  ? "No matching products"
                  : "No products yet"
              }
              description={
                hasFilters
                  ? "Try changing your search or filters."
                  : "Add your first product to start managing inventory and recording sales."
              }
              action={
                hasFilters ? (
                  <Button
                    variant="outline"
                    onClick={resetFilters}
                  >
                    Clear Filters
                  </Button>
                ) : canManage ? (
                  <Button onClick={handleAddProduct}>
                    <Plus className="size-4" />
                    Add Product
                  </Button>
                ) : null
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>SKU</TableHead>

                  {showCosts && (
                    <TableHead className="text-right">
                      Cost Price
                    </TableHead>
                  )}

                  <TableHead className="text-right">
                    Selling Price
                  </TableHead>

                  <TableHead className="text-right">
                    Stock
                  </TableHead>

                  <TableHead>Status</TableHead>

                  {hasActions && (
                    <TableHead className="text-right">
                      Actions
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredProducts.map((product) => {
                  const archived = isArchived(product);

                  return (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex min-w-40 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-light text-primary">
                            <Package
                              className="size-5"
                              strokeWidth={1.8}
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="font-medium text-foreground">
                              {product.name}
                            </p>

                            {product.brand && (
                              <p className="text-xs text-muted-foreground">
                                {product.brand}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {product.category || "—"}
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {product.sku || "—"}
                      </TableCell>

                      {showCosts && (
                        <TableCell className="whitespace-nowrap text-right tabular-nums">
                          {formatCurrency(product.costPrice)}
                        </TableCell>
                      )}

                      <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                        {formatCurrency(product.sellingPrice)}
                      </TableCell>

                      <TableCell className="text-right font-medium tabular-nums">
                        {formatNumber(product.stockQuantity)}
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {archived ? (
                          <Badge variant="neutral">
                            Archived
                          </Badge>
                        ) : (
                          <StockStatus product={product} />
                        )}
                      </TableCell>

                      {hasActions && (
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            {archived ? (
                              canManage && (
<Button
                                variant="ghost"
                                size="icon-sm"
                                title="Restore product"
                                aria-label={`Restore ${product.name}`}
                                onClick={() =>
                                  handleConfirmAction(
                                    product,
                                    "restore"
                                  )
                                }
                              >
                                <RotateCcw className="size-4" />
                              </Button>
)
                            ) : (
                              <>
                                {canManage && (
<Button
                                  variant="ghost"
                                  size="icon-sm"
                                  title="Edit product"
                                  aria-label={`Edit ${product.name}`}
                                  onClick={() =>
                                    handleEditProduct(product)
                                  }
                                >
                                  <Pencil className="size-4" />
                                </Button>
)}

                                {canAdjustStock && (
<Button
                                  variant="ghost"
                                  size="icon-sm"
                                  title="Adjust stock"
                                  aria-label={`Adjust stock for ${product.name}`}
                                  onClick={() =>
                                    handleStockAdjustment(product)
                                  }
                                >
                                  <ArrowLeftRight className="size-4" />
                                </Button>
)}

                                {canManage && (
<Button
                                  variant="ghost"
                                  size="icon-sm"
                                  title="Archive product"
                                  aria-label={`Archive ${product.name}`}
                                  className="text-muted-foreground hover:bg-destructive-light hover:text-destructive"
                                  onClick={() =>
                                    handleConfirmAction(
                                      product,
                                      "archive"
                                    )
                                  }
                                >
                                  <Archive className="size-4" />
                                </Button>
)}
                              </>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {canAdjustStock && (
          <StockAdjustmentDialog
            open={stockDialogOpen}
            onOpenChange={setStockDialogOpen}
            product={selectedProduct}
            onSubmit={handleSaveAdjustment}
          />
      )}

      {/* Product management dialogs */}
      {canManage && (
        <>
          <ProductFormDialog
            open={productDialogOpen}
            onOpenChange={setProductDialogOpen}
            product={showCosts ? selectedProduct : selectedProduct && Object.fromEntries(Object.entries(selectedProduct).filter(([key]) => key !== "costPrice"))}
            showCosts={showCosts}
            onSubmit={handleSaveProduct}
          />



          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title={
              confirmAction === "archive"
                ? "Archive product?"
                : "Restore product?"
            }
            description={
              confirmAction === "archive"
                ? `${selectedProduct?.name ?? "This product"} will no longer be available for new sales. Historical transactions will be retained.`
                : `${selectedProduct?.name ?? "This product"} will become available for sales again.`
            }
            confirmLabel={
              confirmAction === "archive"
                ? "Archive Product"
                : "Restore Product"
            }
            variant={
              confirmAction === "archive"
                ? "destructive"
                : "default"
            }
            onConfirm={handleArchiveOrRestore}
          />
        </>
      )}
    </div>
  );
}

export { ProductsTab };