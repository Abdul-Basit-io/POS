import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText } from "lucide-react";
import { renderCellValue, getBadgeVariant } from "../../lib/formatters";

export function ReportTable({ columns, rows, isLoading, isFetching }) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 p-12 text-center">
        <FileText className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">No data found</p>
        <p className="text-sm text-muted-foreground">Try adjusting your filters.</p>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.key} className={col.type === "currency" || col.type === "number" ? "text-right" : ""}>
                {col.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={row._id || row.product || row.customer || row.store || i}>
              {columns.map((col) => {
                const value = row[col.key];
                const alignRight = col.type === "currency" || col.type === "number";

                return (
                  <TableCell key={col.key} className={alignRight ? "text-right" : ""}>
                    {col.type === "badge" ? (
                      <Badge variant={getBadgeVariant(value)} className="capitalize">
                        {String(value || "—").replace(/_/g, " ")}
                      </Badge>
                    ) : (
                      renderCellValue(value, col.type)
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}