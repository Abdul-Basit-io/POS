import { useState } from "react";
import { useProductInventoryHistory } from "../../hooks/useInventory";
import { OpeningStockDialog } from "./OpeningStockDialog";
import { StockAdjustmentDialog } from "./StockAdjustmentDialog";
import { MovementTypeBadge } from "./MovementTypeBadge";
import { MOVEMENT_TYPE_CONFIG } from "../../config/inventoryMovementTypes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { PackagePlus, Settings2 } from "lucide-react";
import { formatDateTime } from "../../lib/formatters";

export function ProductStockHistoryCard({ product }) {
  const [openingOpen, setOpeningOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const { data, isLoading } = useProductInventoryHistory(product._id, { limit: 10, sortOrder: "desc" });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Stock History</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpeningOpen(true)}>
              <PackagePlus className="mr-2 h-4 w-4" />
              Opening Stock
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAdjustOpen(true)}>
              <Settings2 className="mr-2 h-4 w-4" />
              Adjust Stock
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : data?.movements.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No stock movements recorded yet. Start with an opening stock entry.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead className="text-right">Before → After</TableHead>
                    <TableHead>By</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.movements.map((m) => (
                    <TableRow key={m._id}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDateTime(m.createdAt)}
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
                      <TableCell className="text-sm text-muted-foreground">{m.reason || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <OpeningStockDialog open={openingOpen} onOpenChange={setOpeningOpen} product={product} />
      <StockAdjustmentDialog open={adjustOpen} onOpenChange={setAdjustOpen} product={product} />
    </>
  );
}