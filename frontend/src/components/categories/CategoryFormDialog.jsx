import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { createCategorySchema, updateCategorySchema } from "../../schemas/categorySchemas";
import { useCreateCategory, useUpdateCategory } from "../../hooks/useCategoryMutations";
import { useStoresList } from "../../hooks/useStoresList";
import { useAuth } from "../../hooks/useAuth";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

// mode: "create" | "edit". `category` is only used in edit mode.
export function CategoryFormDialog({ open, onOpenChange, mode, category }) {
  const { user } = useAuth();
  const isEdit = mode === "edit";
  const { data: stores } = useStoresList(); // only fires for admin, per its own `enabled` check

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const isPending = createCategory.isPending || updateCategory.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEdit ? updateCategorySchema : createCategorySchema),
  });

  // Reset form contents whenever the dialog opens fresh, or switches target category
  useEffect(() => {
    if (open) {
      reset(
        isEdit
          ? { name: category?.name, status: category?.status }
          : { name: "", status: "active", store: undefined }
      );
    }
  }, [open, isEdit, category, reset]);

  const onSubmit = async (formData) => {
    try {
      if (isEdit) {
        await updateCategory.mutateAsync({ id: category._id, ...formData });
        toast.success("Category updated successfully");
      } else {
        await createCategory.mutateAsync(formData);
        toast.success("Category created successfully");
      }
      onOpenChange(false);
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message;

      if (status === 409) {
        toast.error(message || "A category with this name already exists in this store.");
      } else if (status === 404) {
        toast.error(message || "Store not found.");
      } else if (status === 400) {
        toast.error(message || "Store is required.");
      } else {
        toast.error(message || `Failed to ${isEdit ? "update" : "create"} category.`);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Category" : "Create Category"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this category's name or status."
              : "Categories help organize products within a store."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} aria-invalid={!!errors.name} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={watch("status")}
              onValueChange={(value) => setValue("status", value, { shouldValidate: true })}
            >
              <SelectTrigger id="status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Store picker only shown to admins creating a category — store_owner's
              store is always resolved server-side via attachStoreScope, and this
              field is never editable once a category exists (store isn't part
              of updateCategorySchema on the backend). */}
          {!isEdit && user?.role === "admin" && (
            <div className="space-y-2">
              <Label htmlFor="store">Store</Label>
              <Select
                value={watch("store")}
                onValueChange={(value) => setValue("store", value, { shouldValidate: true })}
              >
                <SelectTrigger id="store">
                  <SelectValue placeholder="Select a store" />
                </SelectTrigger>
                <SelectContent>
                  {stores?.map((store) => (
                    <SelectItem key={store._id} value={store._id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.store && <p className="text-sm text-destructive">{errors.store.message}</p>}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}