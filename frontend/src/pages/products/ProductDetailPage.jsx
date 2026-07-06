import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useProduct } from "../../hooks/useProducts";
import { useAuth } from "../../hooks/useAuth";
import { ProductStatusToggle } from "../../components/products/ProductStatusToggle";
import { ProductFormDialog } from "../../components/products/ProductFormDialog";
import { DeleteProductDialog } from "../../components/products/DeleteProductDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Pencil, Trash2, Package, TrendingUp, TrendingDown } from "lucide-react";
import { formatCurrency, formatDateTime, calculateMargin } from "../../lib/formatters";
import { ProductStockHistoryCard } from "../../components/inventory/ProductStockHistoryCard";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: product, isLoading, isError } = useProduct(id);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium">Product not found.</p>
        <Button variant="outline" onClick={() => navigate("/products")}>
          Back to Products
        </Button>
      </div>
    );
  }

  const { margin, marginPercent } = calculateMargin(product.purchasePrice, product.salePrice);
  const isLowStock = product.currentStock <= product.minimumStock;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/products")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{product.name}</h1>
            <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Image + status */}
        <Card>
          <CardContent className="pt-6">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="aspect-square w-full rounded-md object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-md bg-muted">
                <Package className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <ProductStatusToggle product={product} />
            </div>
          </CardContent>
        </Card>

        {/* Core details */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Category</p>
              <p className="text-sm font-medium">{product.category?.name}</p>
            </div>
            {user?.role === "admin" && (
              <div>
                <p className="text-xs text-muted-foreground">Store</p>
                <p className="text-sm font-medium">{product.store?.name}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Current Stock</p>
              <p className={`text-sm font-medium ${isLowStock ? "text-amber-600" : ""}`}>
                {product.currentStock}
                {isLowStock && (
                  <Badge variant="outline" className="ml-2 text-amber-600">
                    Low Stock
                  </Badge>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Minimum Stock</p>
              <p className="text-sm font-medium">{product.minimumStock}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Purchase Price</p>
              <p className="text-sm font-medium">{formatCurrency(product.purchasePrice)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sale Price</p>
              <p className="text-sm font-medium">{formatCurrency(product.salePrice)}</p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground">Margin</p>
              <p
                className={`flex items-center gap-1 text-sm font-medium ${
                  margin >= 0 ? "text-emerald-600" : "text-destructive"
                }`}
              >
                {margin >= 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                {formatCurrency(margin)} ({marginPercent.toFixed(1)}%)
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audit trail */}
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Created by</span>
            <span>
              {product.createdBy?.name || "—"} · {formatDateTime(product.createdAt)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last updated by</span>
            <span>
              {product.updatedBy?.name || "—"} · {formatDateTime(product.updatedAt)}
            </span>
          </div>
        </CardContent>
      </Card>

      <ProductStockHistoryCard product={product} />
      <ProductFormDialog open={editOpen} onOpenChange={setEditOpen} mode="edit" product={product} />
      <DeleteProductDialog open={deleteOpen} onOpenChange={setDeleteOpen} product={product} />
    </div>
  );
}