import toast from "react-hot-toast";
import { useDeleteCategory } from "../../hooks/useCategoryMutations";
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

export function DeleteCategoryDialog({ open, onOpenChange, category }) {
  const deleteCategory = useDeleteCategory();

  const handleConfirm = async () => {
    try {
      await deleteCategory.mutateAsync(category._id);
      toast.success("Category deleted successfully");
      onOpenChange(false);
    } catch (error) {
      const message = error.response?.data?.message;
      // Backend returns 409 specifically when products still reference this
      // category — surface that exact reason rather than a generic failure.
      toast.error(message || "Failed to delete category.");
      onOpenChange(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{category?.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone. If any products are still assigned to this
            category, the deletion will be blocked until they're reassigned or removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={deleteCategory.isPending}>
            {deleteCategory.isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}