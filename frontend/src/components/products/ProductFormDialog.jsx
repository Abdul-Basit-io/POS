import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { createProductSchema, updateProductSchema } from "../../schemas/productSchemas";
import { useCreateProduct, useUpdateProduct } from "../../hooks/useProductMutations";
import { useCategoriesList } from "../../hooks/useCategoriesList";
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

export function ProductFormDialog({ open, onOpenChange, mode, product }) {
  const { user } = useAuth();
  const isEdit = mode === "edit";
  const isAdmin = user?.role === "admin";

  // Admin must pick a store before categories can load; store_owner never
  // sees this control, their own store is implicit throughout.
  const [selectedStore, setSelectedStore] = useState(product?.store?._id || "");
  const { data: stores } = useStoresList();
  const { data: categories, isLoading: categoriesLoading } = useCategoriesList(selectedStore);

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isPending = createProduct.isPending || updateProduct.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEdit ? updateProductSchema : createProductSchema),
  });

  useEffect(() => {
    if (open) {
      if (isEdit && product) {
        setSelectedStore(product.store?._id);
        reset({
          name: product.name,
          image: product.image || "",
          category: product.category?._id,
          currentStock: product.currentStock,
          minimumStock: product.minimumStock,
          purchasePrice: product.purchasePrice,
          salePrice: product.salePrice,
        });
      } else {
        setSelectedStore("");
        reset({
          name: "",
          image: "",
          category: undefined,
          currentStock: 0,
          minimumStock: 0,
          purchasePrice: undefined,
          salePrice: undefined,
          // store intentionally omitted here — stays undefined, which
          // objectIdSchema.optional() allows. Only set when an admin actually
          // picks one, via handleStoreChange's setValue("store", ...) below.
        });
      }
    }
  }, [open, isEdit, product, reset]);
  const handleStoreChange = (value) => {
    setSelectedStore(value);
    setValue("store", value, { shouldValidate: true });
    setValue("category", undefined); // reset category — it belonged to the previous store
  };
  const onInvalid = (formErrors) => {
    toast.error("Please check the highlighted fields.");
  };
  const onSubmit = async (formData) => {
    // Empty string image should be omitted rather than sent as "" — the
    // model defaults to '' anyway, but this keeps payloads clean.
    const payload = { ...formData };
    if (!payload.image) delete payload.image;

    try {
      if (isEdit) {
        await updateProduct.mutateAsync({ id: product._id, ...payload });
        toast.success("Product updated successfully");
      } else {
        await createProduct.mutateAsync(payload);
        toast.success("Product created successfully");
      }
      onOpenChange(false);
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message;

      if (status === 409) {
        toast.error(message || "A product with this SKU already exists.");
      } else if (status === 404) {
        toast.error(message || "Category not found for this store.");
      } else if (status === 400) {
        toast.error(message || "Store is required.");
      } else {
        toast.error(message || `Failed to ${isEdit ? "update" : "create"} product.`);
      }
    }
  };

  // Admin creating a new product needs a store selected before the rest of
  // the form is usable — categories can't load without it.
  const needsStoreFirst = !isEdit && isAdmin && !selectedStore;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Product" : "Create Product"}</DialogTitle>
          <DialogDescription>
            {isEdit ? `SKU: ${product?.sku}` : "SKU will be generated automatically."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-4">
          {!isEdit && isAdmin && (
            <div className="space-y-2">
              <Label htmlFor="store">Store</Label>
              <Select value={selectedStore} onValueChange={handleStoreChange}>
                <SelectTrigger id="store">
                  <SelectValue placeholder="Select a store first" />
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

          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" disabled={needsStoreFirst} {...register("name")} aria-invalid={!!errors.name} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={watch("category") || ""}
              onValueChange={(value) => setValue("category", value, { shouldValidate: true })}
              disabled={needsStoreFirst || categoriesLoading}
            >
              <SelectTrigger id="category">
                <SelectValue placeholder={categoriesLoading ? "Loading..." : "Select a category"}>
                  {categories?.find((c) => c._id === watch("category"))?.name}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories?.length === 0 && (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    No active categories — create one first.
                  </div>
                )}
                {categories?.map((cat) => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Image URL (optional)</Label>
            <Input id="image" disabled={needsStoreFirst} placeholder="https://..." {...register("image")} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="currentStock">Current Stock</Label>
              <Input
                id="currentStock"
                type="number"
                disabled={needsStoreFirst}
                {...register("currentStock")}
                aria-invalid={!!errors.currentStock}
              />
              {errors.currentStock && (
                <p className="text-sm text-destructive">{errors.currentStock.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="minimumStock">Minimum Stock</Label>
              <Input
                id="minimumStock"
                type="number"
                disabled={needsStoreFirst}
                {...register("minimumStock")}
                aria-invalid={!!errors.minimumStock}
              />
              {errors.minimumStock && (
                <p className="text-sm text-destructive">{errors.minimumStock.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="purchasePrice">Purchase Price</Label>
              <Input
                id="purchasePrice"
                type="number"
                step="0.01"
                disabled={needsStoreFirst}
                {...register("purchasePrice")}
                aria-invalid={!!errors.purchasePrice}
              />
              {errors.purchasePrice && (
                <p className="text-sm text-destructive">{errors.purchasePrice.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="salePrice">Sale Price</Label>
              <Input
                id="salePrice"
                type="number"
                step="0.01"
                disabled={needsStoreFirst}
                {...register("salePrice")}
                aria-invalid={!!errors.salePrice}
              />
              {errors.salePrice && <p className="text-sm text-destructive">{errors.salePrice.message}</p>}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || needsStoreFirst}>
              {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}