import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useResetSettings } from "../../hooks/useSettings";

// Deliberately a single "reset everything" action, not a per-tab reset —
// resetSettingsByStore on the backend resets every editable group in one
// call, there's no endpoint to reset just one group. A per-tab reset button
// here would promise granularity the API can't deliver.
export default function ResetSettingsDialog({ storeId }) {
  const resetSettings = useResetSettings(storeId);

  return (
    <AlertDialog>
      {/* Base UI pattern — never asChild on a *Trigger component */}
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Reset all settings to default
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all settings to default?</AlertDialogTitle>
          <AlertDialogDescription>
            This resets every setting in General, Business, Invoice, Tax, Inventory, Sales, and
            Appearance back to their default values. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => resetSettings.mutate()}
            disabled={resetSettings.isPending}
          >
            {resetSettings.isPending ? "Resetting..." : "Reset everything"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}