import { useState } from "react";
import toast from "react-hot-toast";
import { useUpdateStoreStatus } from "../../hooks/useStoreMutations";
import { Switch } from "@/components/ui/switch";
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

export function StoreStatusToggle({ store }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const updateStatus = useUpdateStoreStatus();
  const isActive = store.status === "active";
  const nextStatus = isActive ? "inactive" : "active";

  const handleConfirm = async () => {
    try {
      await updateStatus.mutateAsync({ id: store._id, status: nextStatus });
      toast.success(`Store ${nextStatus === "active" ? "activated" : "deactivated"}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update store status.");
    } finally {
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <Switch checked={isActive} onCheckedChange={() => setConfirmOpen(true)} />

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isActive ? "Deactivate this store?" : "Activate this store?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isActive
                ? `${store.name}'s owner will immediately lose the ability to create products, ring up sales, or adjust inventory until reactivated.`
                : `${store.name} will regain full access to the system.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={updateStatus.isPending}>
              {updateStatus.isPending ? "Updating..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}