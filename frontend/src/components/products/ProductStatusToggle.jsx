import toast from "react-hot-toast";
import { useUpdateProduct } from "../../hooks/useProductMutations";
import { Switch } from "@/components/ui/switch";

export function ProductStatusToggle({ product }) {
  const updateProduct = useUpdateProduct();
  const isActive = product.status === "active";

  const handleToggle = async () => {
    const nextStatus = isActive ? "inactive" : "active";
    try {
      await updateProduct.mutateAsync({ id: product._id, status: nextStatus });
      toast.success(`"${product.name}" marked ${nextStatus}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Switch checked={isActive} onCheckedChange={handleToggle} disabled={updateProduct.isPending} />
      <span className="text-sm text-muted-foreground">{isActive ? "Active" : "Inactive"}</span>
    </div>
  );
}