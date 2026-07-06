import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { inventorySchema } from "@/schemas/settingsSchema";
import { useUpdateSettings } from "../../hooks/useSettings";

export default function InventorySettingsForm({ settings, storeId }) {
  const updateSettings = useUpdateSettings(storeId);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(inventorySchema),
    mode: "onBlur",
    defaultValues: {
      lowStockAlert: settings.inventory?.lowStockAlert ?? 5,
      allowNegativeStock: settings.inventory?.allowNegativeStock ?? false,
    },
  });

  const onSubmit = (values) => {
    updateSettings.mutate({
      inventory: { ...values, lowStockAlert: Number(values.lowStockAlert) },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
          <CardDescription>Low stock alerts and whether stock can go negative.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2 sm:max-w-xs">
            <Label htmlFor="lowStockAlert">Low stock alert threshold</Label>
            <Input
              id="lowStockAlert"
              type="number"
              min={0}
              step={1}
              {...register("lowStockAlert", { valueAsNumber: true })}
            />
            {errors.lowStockAlert && (
              <p className="text-sm text-destructive">{errors.lowStockAlert.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="allowNegativeStock">Allow negative stock</Label>
            </div>
            <Controller
              name="allowNegativeStock"
              control={control}
              render={({ field }) => (
                <Switch id="allowNegativeStock" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={!isDirty || updateSettings.isPending}>
            {updateSettings.isPending ? "Saving..." : "Save changes"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}