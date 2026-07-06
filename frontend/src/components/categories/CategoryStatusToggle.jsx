import toast from "react-hot-toast";
import { useUpdateCategory } from "../../hooks/useCategoryMutations";
import { Switch } from "@/components/ui/switch";

// No confirmation dialog here, unlike StoreStatusToggle — deactivating a
// category just hides it from active-only pickers elsewhere (e.g. a future
// Product form's category dropdown), it doesn't lock anyone out of the
// system the way deactivating a Store does. Low-stakes, so a direct toggle
// with a toast is enough.
export function CategoryStatusToggle({ category }) {
  const updateCategory = useUpdateCategory();
  const isActive = category.status === "active";

  const handleToggle = async () => {
    const nextStatus = isActive ? "inactive" : "active";
    try {
      await updateCategory.mutateAsync({ id: category._id, status: nextStatus });
      toast.success(`"${category.name}" marked ${nextStatus}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Switch checked={isActive} onCheckedChange={handleToggle} disabled={updateCategory.isPending} />
      <span className="text-sm text-muted-foreground">{isActive ? "Active" : "Inactive"}</span>
    </div>
  );
}