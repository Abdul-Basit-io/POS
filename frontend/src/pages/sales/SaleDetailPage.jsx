import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useSale } from "../../hooks/useSales";
import { useUpdateSaleNotes } from "../../hooks/useSaleMutations";
import { CancelSaleDialog } from "../../components/sales/CancelSaleDialog";
import { UpdatePaymentDialog } from "../../components/sales/UpdatePaymentDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Ban, User, Receipt, Wallet, Printer } from "lucide-react";
import { formatCurrency, formatDateTime } from "../../lib/formatters";

const paymentStatusVariant = { paid: "default", partial: "outline", unpaid: "destructive" };

export default function SaleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: sale, isLoading, isError } = useSale(id);
  const updateNotes = useUpdateSaleNotes();

  const [notes, setNotes] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  // Seed the local textarea once the sale loads.
  useEffect(() => {
    if (sale) setNotes(sale.notes || "");
  }, [sale]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !sale) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium">Sale not found.</p>
        <Button variant="outline" onClick={() => navigate("/sales")}>
          Back to Sales
        </Button>
      </div>
    );
  }

  const isCancelled = sale.status === "cancelled";
  const notesChanged = notes !== (sale.notes || "");

  const handlePrint = () => window.print();

  const handleSaveNotes = async () => {
    try {
      await updateNotes.mutateAsync({ id: sale._id, notes });
      toast.success("Notes updated");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update notes.");
    }
  };

  return (
    <>
    <div className="space-y-6 print:hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/sales")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{sale.invoiceNumber}</h1>
            <p className="text-sm text-muted-foreground">{formatDateTime(sale.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isCancelled ? "destructive" : "outline"}>{sale.status}</Badge>
          <Button variant="outline" size="sm" onClick={handlePrint} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" />
            Print Receipt
          </Button>
          {!isCancelled && (
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
              <Ban className="mr-2 h-4 w-4 text-destructive" />
              Cancel Sale
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer</CardTitle>
          </CardHeader>
          <CardContent>
            {sale.customer ? (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{sale.customer.name}</p>
                  <p className="text-xs text-muted-foreground">{sale.customer.phone}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Walk-in customer</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Payment</CardTitle>
            {!isCancelled && (
              <Button variant="ghost" size="sm" onClick={() => setPaymentOpen(true)}>
                <Wallet className="mr-2 h-4 w-4" />
                Update
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Method</span>
              <span className="capitalize">{sale.paymentMethod.replace("_", " ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={paymentStatusVariant[sale.paymentStatus]}>{sale.paymentStatus}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paid</span>
              <span>{formatCurrency(sale.amountPaid)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Due</span>
              <span className={sale.amountDue > 0 ? "font-medium text-amber-600" : ""}>
                {formatCurrency(sale.amountDue)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Totals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>-{formatCurrency(sale.discount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>+{formatCurrency(sale.tax)}</span>
            </div>
            <div className="flex justify-between border-t pt-1 font-semibold">
              <span>Grand Total</span>
              <span>{formatCurrency(sale.grandTotal)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-4 w-4" />
            Items
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead className="text-right">Tax</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{item.sku}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.salePrice)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.discount)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.tax)}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(item.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add a note about this sale..."
          />
          <Button size="sm" disabled={!notesChanged || updateNotes.isPending} onClick={handleSaveNotes}>
            {updateNotes.isPending ? "Saving..." : "Save Notes"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Created by</span>
            <span>
              {sale.createdBy?.name || "—"} · {formatDateTime(sale.createdAt)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last updated by</span>
            <span>
              {sale.updatedBy?.name || "—"} · {formatDateTime(sale.updatedAt)}
            </span>
          </div>
        </CardContent>
      </Card>

      <CancelSaleDialog open={cancelOpen} onOpenChange={setCancelOpen} sale={sale} />
      <UpdatePaymentDialog open={paymentOpen} onOpenChange={setPaymentOpen} sale={sale} />
    </div>

    {/* Print-only receipt. Hidden on screen, shown only when handlePrint()
        triggers window.print() — kept as a separate simple layout rather
        than reusing the cards above, since a receipt needs to print cleanly
        on a narrow roll/A4 page without the app chrome, buttons, or shadows. */}
    <div className="hidden print:block p-6 text-sm">
      <div className="mb-4 text-center">
        <h1 className="text-lg font-bold">{sale.invoiceNumber}</h1>
        <p>{formatDateTime(sale.createdAt)}</p>
        {isCancelled && <p className="font-semibold">*** CANCELLED ***</p>}
      </div>

      <div className="mb-3 flex justify-between">
        <span>Customer</span>
        <span>{sale.customer?.name || "Walk-in customer"}</span>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="py-1 text-left">Item</th>
            <th className="py-1 text-right">Qty</th>
            <th className="py-1 text-right">Price</th>
            <th className="py-1 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item, i) => (
            <tr key={i} className="border-b">
              <td className="py-1">{item.productName}</td>
              <td className="py-1 text-right">{item.quantity}</td>
              <td className="py-1 text-right">{formatCurrency(item.salePrice)}</td>
              <td className="py-1 text-right">{formatCurrency(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 space-y-1">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatCurrency(sale.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Discount</span>
          <span>-{formatCurrency(sale.discount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Tax</span>
          <span>+{formatCurrency(sale.tax)}</span>
        </div>
        <div className="flex justify-between border-t pt-1 font-bold">
          <span>Grand Total</span>
          <span>{formatCurrency(sale.grandTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Paid ({sale.paymentMethod.replace("_", " ")})</span>
          <span>{formatCurrency(sale.amountPaid)}</span>
        </div>
        <div className="flex justify-between">
          <span>Due</span>
          <span>{formatCurrency(sale.amountDue)}</span>
        </div>
      </div>

      {sale.notes && (
        <div className="mt-3 border-t pt-2">
          <p className="font-semibold">Notes</p>
          <p>{sale.notes}</p>
        </div>
      )}

      <p className="mt-4 text-center text-xs">Thank you for your business!</p>
    </div>
    </>
  );
}