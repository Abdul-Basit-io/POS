import toast from "react-hot-toast";
import { useUpdateCustomer } from "../../hooks/useCustomerMutations";
import { Switch } from "@/components/ui/switch";

export function CustomerStatusToggle({ customer }) {
  const updateCustomer = useUpdateCustomer();

  const handleToggle = async (checked) => {
    try {
      await updateCustomer.mutateAsync({
        id: customer._id,
        status: checked ? "active" : "inactive",
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={customer.status === "active"}
        onCheckedChange={handleToggle}
        disabled={updateCustomer.isPending}
      />
      <span className="text-sm text-muted-foreground">
        {customer.status === "active" ? "Active" : "Inactive"}
      </span>
    </div>
  );
}