import toast from "react-hot-toast";
import { useCancelSale } from "../../hooks/useSaleMutations";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function CancelSaleDialog({ open, onOpenChange, sale }) {
  const cancelSale = useCancelSale();

  const handleCancel = async () => {
    try {
      await cancelSale.mutateAsync(sale._id);
      toast.success("Sale cancelled and stock restored");
      onOpenChange(false);
    } catch (error) {
      // Backend returns 409 if already cancelled — surface that exact reason.
      toast.error(error.response?.data?.message || "Failed to cancel sale.");
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel Sale</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to cancel invoice "{sale?.invoiceNumber}"? This will restore stock
            for every item on this sale. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={cancelSale.isPending}>Back</AlertDialogCancel>
          <Button variant="destructive" onClick={handleCancel} disabled={cancelSale.isPending}>
            {cancelSale.isPending ? "Cancelling..." : "Cancel Sale"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}