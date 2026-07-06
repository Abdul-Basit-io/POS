import toast from "react-hot-toast";
import { useDeleteProduct } from "../../hooks/useProductMutations";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function DeleteProductDialog({ open, onOpenChange, product }) {
  const deleteProduct = useDeleteProduct();

  const handleConfirm = async () => {
    try {
      await deleteProduct.mutateAsync(product._id);
      toast.success("Product deleted successfully");
      onOpenChange(false);
    } catch (error) {
      // Backend returns 409 specifically when the product has sale history —
      // that message already tells the user to deactivate instead, so just
      // surface it as-is rather than a generic failure.
      toast.error(error.response?.data?.message || "Failed to delete product.");
      onOpenChange(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{product?.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone. If this product has any sale history, deletion
            will be blocked — mark it inactive instead to hide it from new sales
            while keeping historical records intact.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={deleteProduct.isPending}>
            {deleteProduct.isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}