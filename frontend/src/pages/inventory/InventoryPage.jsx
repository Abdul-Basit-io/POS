import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useInventoryHistory, useLowStockProducts } from "../../hooks/useInventory";
import { useStoresList } from "../../hooks/useStoresList";
import { useProducts } from "../../hooks/useProducts";
import { MovementTypeBadge } from "../../components/inventory/MovementTypeBadge";
import { MOVEMENT_TYPE_CONFIG, MOVEMENT_TYPE_OPTIONS } from "../../config/inventoryMovementTypes";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, History, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDateTime } from "../../lib/formatters";

export default function InventoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data: stores } = useStoresList();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
        <p className="text-sm text-muted-foreground">Stock movement history and low stock alerts</p>
      </div>

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            Movement History
          </TabsTrigger>
          <TabsTrigger value="low-stock" className="gap-2">
            <AlertTriangle className="h-4 w-4" />
            Low Stock
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="mt-4">
          <HistoryTab isAdmin={isAdmin} stores={stores} />
        </TabsContent>

        <TabsContent value="low-stock" className="mt-4">
          <LowStockTab isAdmin={isAdmin} stores={stores} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function HistoryTab({ isAdmin, stores }) {
  const [type, setType] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = useInventoryHistory({
    type: type === "all" ? undefined : type,
    store: isAdmin && storeFilter !== "all" ? storeFilter : undefined,
    page,
    limit: 15,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Select
          value={type}
          onValueChange={(v) => {
            setType(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {MOVEMENT_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isAdmin && (
          <Select
            value={storeFilter}
            onValueChange={(v) => {
              setStoreFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Stores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stores</SelectItem>
              {stores?.map((store) => (
                <SelectItem key={store._id} value={store._id}>
                  {store.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : data.movements.length === 0 ? (
            <p className="p-12 text-center text-sm text-muted-foreground">No stock movements found.</p>
          ) : (
            <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead className="text-right">Before → After</TableHead>
                    <TableHead>By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.movements.map((m) => (
                    <TableRow key={m._id}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDateTime(m.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link to={`/products/${m.product?._id}`} className="hover:underline">
                          {m.product?.name || "Deleted product"}
                        </Link>
                        <div className="text-xs text-muted-foreground">{m.product?.sku}</div>
                      </TableCell>
                      <TableCell>
                        <MovementTypeBadge type={m.type} />
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {MOVEMENT_TYPE_CONFIG[m.type]?.sign}
                        {m.quantity}
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {m.previousStock} → {m.newStock}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{m.createdBy?.name || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {data.currentPage} of {data.totalPages} — {data.totalMovements} movements total
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function LowStockTab({ isAdmin, stores }) {
  const [storeFilter, setStoreFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = useLowStockProducts({
    store: isAdmin && storeFilter !== "all" ? storeFilter : undefined,
    page,
    limit: 15,
  });

  return (
    <div className="space-y-4">
      {isAdmin && (
        <Select
          value={storeFilter}
          onValueChange={(v) => {
            setStoreFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Stores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stores</SelectItem>
            {stores?.map((store) => (
              <SelectItem key={store._id} value={store._id}>
                {store.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : data.products.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <AlertTriangle className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No low stock products</p>
              <p className="text-sm text-muted-foreground">Everything is sufficiently stocked.</p>
            </div>
          ) : (
            <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    {isAdmin && <TableHead>Store</TableHead>}
                    <TableHead className="text-right">Current Stock</TableHead>
                    <TableHead className="text-right">Minimum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.products.map((p) => (
                    <TableRow key={p._id}>
                      <TableCell className="font-medium">
                        <Link to={`/products/${p._id}`} className="hover:underline">
                          {p.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.category?.name}</TableCell>
                      {isAdmin && (
                        <TableCell className="text-sm text-muted-foreground">{p.store?.name}</TableCell>
                      )}
                      <TableCell className="text-right">
                        <Badge variant={p.currentStock === 0 ? "destructive" : "secondary"}>
                          {p.currentStock}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{p.minimumStock}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {data.currentPage} of {data.totalPages} — {data.totalProducts} products total
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}