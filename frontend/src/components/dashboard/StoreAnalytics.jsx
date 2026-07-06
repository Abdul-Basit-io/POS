import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Store, CheckCircle2, XCircle } from "lucide-react";
import { formatCurrency, formatNumber } from "../../lib/formatters";

export function StoreAnalytics({ storeAnalytics }) {
  if (!storeAnalytics) return null;

  const { totalStores, activeStores, inactiveStores, topPerformingStores } = storeAnalytics;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Stores</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(totalStores)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(activeStores)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Inactive</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(inactiveStores)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Performing Stores</CardTitle>
        </CardHeader>
        <CardContent>
          {topPerformingStores.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No stores yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Store</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sales</TableHead>
                    <TableHead className="text-right">Products</TableHead>
                    <TableHead className="text-right">Customers</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topPerformingStores.map((store) => (
                    <TableRow key={store.store}>
                      <TableCell className="font-medium">{store.storeName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {store.owner?.name || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={store.status === "active" ? "default" : "secondary"}>
                          {store.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatNumber(store.salesCount)}</TableCell>
                      <TableCell className="text-right">{formatNumber(store.productsCount)}</TableCell>
                      <TableCell className="text-right">{formatNumber(store.customersCount)}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(store.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}