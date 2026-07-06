import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useSales } from "../../hooks/useSales";
import { useStoresList } from "../../hooks/useStoresList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, ChevronLeft, ChevronRight, Receipt } from "lucide-react";
import { formatCurrency, formatDateTime, toISODateTime } from "../../lib/formatters";

const paymentStatusVariant = { paid: "default", partial: "outline", unpaid: "destructive" };

export default function SalesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();

  const { data: stores } = useStoresList();
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [status, setStatus] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 400);
  const resetToFirstPage = () => setPage(1);

  const { data, isLoading, isError, isFetching } = useSales({
    search: debouncedSearch || undefined,
    paymentStatus: paymentStatus === "all" ? undefined : paymentStatus,
    status: status === "all" ? undefined : status,
    store: isAdmin && storeFilter !== "all" ? storeFilter : undefined,
    startDate: startDate ? toISODateTime(startDate) : undefined,
    endDate: endDate ? toISODateTime(endDate, true) : undefined,
    page,
    limit: 10,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sales</h1>
          <p className="text-sm text-muted-foreground">View and manage sales transactions</p>
        </div>
        <Button className="gap-2" onClick={() => navigate("/sales/new")}>
          <Plus className="h-4 w-4" />
          New Sale
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by invoice, customer name, or phone..."
            className="pl-8"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetToFirstPage();
            }}
          />
        </div>

        <Select value={paymentStatus} onValueChange={(v) => { setPaymentStatus(v); resetToFirstPage(); }}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Payments</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="unpaid">Unpaid</SelectItem>
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={(v) => { setStatus(v); resetToFirstPage(); }}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        {isAdmin && (
          <Select value={storeFilter} onValueChange={(v) => { setStoreFilter(v); resetToFirstPage(); }}>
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

        <Input
          type="date"
          className="w-[150px]"
          value={startDate}
          onChange={(e) => { setStartDate(e.target.value); resetToFirstPage(); }}
        />
        <Input
          type="date"
          className="w-[150px]"
          value={endDate}
          onChange={(e) => { setEndDate(e.target.value); resetToFirstPage(); }}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : isError ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Failed to load sales. Please try again.
            </p>
          ) : data.sales.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <Receipt className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No sales found</p>
              <p className="text-sm text-muted-foreground">
                {search || paymentStatus !== "all" || status !== "all"
                  ? "Try adjusting your search or filters."
                  : "Ring up your first sale to get started."}
              </p>
            </div>
          ) : (
            <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Date</TableHead>
                    {isAdmin && <TableHead>Store</TableHead>}
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.sales.map((sale) => (
                    <TableRow
                      key={sale._id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/sales/${sale._id}`)}
                    >
                      <TableCell className="font-medium">{sale.invoiceNumber}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {sale.customer?.name || "Walk-in"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTime(sale.createdAt)}
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-sm text-muted-foreground">
                          {sale.store?.name || "—"}
                        </TableCell>
                      )}
                      <TableCell>
                        <Badge variant={paymentStatusVariant[sale.paymentStatus]}>{sale.paymentStatus}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(sale.grandTotal)}</TableCell>
                      <TableCell>
                        <Badge variant={sale.status === "cancelled" ? "destructive" : "outline"}>
                          {sale.status}
                        </Badge>
                      </TableCell>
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
            Page {data.currentPage} of {data.totalPages} — {data.totalSales} sales total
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