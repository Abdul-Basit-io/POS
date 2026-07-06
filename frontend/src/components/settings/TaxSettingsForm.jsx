import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { taxSchema } from "@/schemas/settingsSchema";
import { useUpdateSettings } from "../../hooks/useSettings";

export default function TaxSettingsForm({ settings, storeId }) {
  const updateSettings = useUpdateSettings(storeId);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(taxSchema),
    mode: "onBlur",
    defaultValues: {
      enableTax: settings.tax?.enableTax ?? true,
      defaultTaxRate: settings.tax?.defaultTaxRate ?? 0,
    },
  });

  const taxEnabled = watch("enableTax");

  const onSubmit = (values) => {
    updateSettings.mutate({ tax: { ...values, defaultTaxRate: Number(values.defaultTaxRate) } });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Tax</CardTitle>
          <CardDescription>Whether tax is applied to sales, and the default rate.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="enableTax">Enable tax</Label>
            </div>
            <Controller
              name="enableTax"
              control={control}
              render={({ field }) => (
                <Switch id="enableTax" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <div className="space-y-2 sm:max-w-xs">
            <Label htmlFor="defaultTaxRate">Default tax rate (%)</Label>
            <Input
              id="defaultTaxRate"
              type="number"
              min={0}
              max={100}
              step="0.01"
              disabled={!taxEnabled}
              {...register("defaultTaxRate", { valueAsNumber: true })}
            />
            {errors.defaultTaxRate && (
              <p className="text-sm text-destructive">{errors.defaultTaxRate.message}</p>
            )}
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