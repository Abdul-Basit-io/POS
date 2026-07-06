import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// NOTE: exact Product field names (beyond currentStock/minimumStock, which
// are confirmed from dashboard.service.js's LOW_STOCK_MATCH) are assumed
// here as `name` and `sku` — verify against product.model.js once shared,
// in case the actual fields differ.
export function LowStockTable({ lowStock }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Low Stock Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        {lowStock.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            All products are sufficiently stocked.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  {!lowStock[0]?.store?.name ? null : <TableHead>Store</TableHead>}
                  <TableHead className="text-right">Current Stock</TableHead>
                  <TableHead className="text-right">Minimum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStock.map((product) => (
                  <TableRow key={product._id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.category?.name || "Uncategorized"}</TableCell>
                    {product.store?.name && <TableCell>{product.store.name}</TableCell>}
                    <TableCell className="text-right">
                      <Badge variant={product.currentStock === 0 ? "destructive" : "secondary"}>
                        {product.currentStock}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {product.minimumStock}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}