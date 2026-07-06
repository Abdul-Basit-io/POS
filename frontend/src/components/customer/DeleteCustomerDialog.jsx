import toast from "react-hot-toast";
import { useDeleteCustomer } from "../../hooks/useCustomerMutations";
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

// `onDeleted` is optional — CustomerDetailPage uses it to navigate back to
// the list once the record it's showing no longer exists; CustomersPage
// doesn't need it since the row just disappears from the invalidated table.
export function DeleteCustomerDialog({ open, onOpenChange, customer, onDeleted }) {
  const deleteCustomer = useDeleteCustomer();

  const handleDelete = async () => {
    try {
      await deleteCustomer.mutateAsync(customer._id);
      toast.success("Customer deleted successfully");
      onOpenChange(false);
      onDeleted?.();
    } catch (error) {
      // Backend returns 409 specifically when sales are linked to this
      // customer — surface that exact reason instead of a generic message.
      toast.error(error.response?.data?.message || "Failed to delete customer.");
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Customer</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete "{customer?.name}"? This cannot be undone. Customers
            with linked sales cannot be deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteCustomer.isPending}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteCustomer.isPending}>
            {deleteCustomer.isPending ? "Deleting..." : "Delete"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}