import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useUpdateSalePayment } from "../../hooks/useSaleMutations";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "../../lib/formatters";

const PAYMENT_STATUSES = ["unpaid", "partial", "paid"];

export function UpdatePaymentDialog({ open, onOpenChange, sale }) {
  const updatePayment = useUpdateSalePayment();

  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [amountPaid, setAmountPaid] = useState("0");

  // Seed the form from the sale each time the dialog is (re)opened.
  useEffect(() => {
    if (sale && open) {
      setPaymentStatus(sale.paymentStatus);
      setAmountPaid(String(sale.amountPaid ?? 0));
    }
  }, [sale, open]);

  const parsedAmountPaid = Number(amountPaid);
  const isValidAmount = amountPaid !== "" && !Number.isNaN(parsedAmountPaid) && parsedAmountPaid >= 0;
  const amountDuePreview = sale ? Math.max(sale.grandTotal - (isValidAmount ? parsedAmountPaid : 0), 0) : 0;

  const handleSave = async () => {
    if (!isValidAmount) {
      toast.error("Enter a valid amount paid.");
      return;
    }

    try {
      await updatePayment.mutateAsync({
        id: sale._id,
        paymentStatus,
        amountPaid: parsedAmountPaid,
      });
      toast.success("Payment updated");
      onOpenChange(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update payment.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Payment</DialogTitle>
          <DialogDescription>
            Update the payment status and amount paid for invoice "{sale?.invoiceNumber}".
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="paymentStatus">Payment Status</Label>
            <Select value={paymentStatus} onValueChange={setPaymentStatus}>
              <SelectTrigger id="paymentStatus">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status} className="capitalize">
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amountPaid">Amount Paid</Label>
            <Input
              id="amountPaid"
              type="number"
              min="0"
              step="0.01"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
            />
          </div>

          {sale && (
            <div className="flex justify-between rounded-md bg-muted px-3 py-2 text-sm">
              <span className="text-muted-foreground">Amount Due (after save)</span>
              <span className={amountDuePreview > 0 ? "font-medium text-amber-600" : "font-medium"}>
                {formatCurrency(amountDuePreview)}
              </span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={updatePayment.isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updatePayment.isPending || !isValidAmount}>
            {updatePayment.isPending ? "Saving..." : "Save Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}