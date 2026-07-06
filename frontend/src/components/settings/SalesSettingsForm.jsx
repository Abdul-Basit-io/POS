import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { salesSchema, SALE_PAYMENT_METHODS } from "@/schemas/settingsSchema";
import { useUpdateSettings } from "../../hooks/useSettings";

// Display labels for the raw enum values — snake_case values stay exactly
// as the backend expects (bank_transfer, mobile_wallet), only the label
// shown to the person is formatted.
const PAYMENT_METHOD_LABELS = {
  cash: "Cash",
  card: "Card",
  bank_transfer: "Bank transfer",
  mobile_wallet: "Mobile wallet",
  mixed: "Mixed",
};

export default function SalesSettingsForm({ settings, storeId }) {
  const updateSettings = useUpdateSettings(storeId);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(salesSchema),
    mode: "onBlur",
    defaultValues: {
      allowWalkInCustomer: settings.sales?.allowWalkInCustomer ?? true,
      defaultPaymentMethod: settings.sales?.defaultPaymentMethod ?? "cash",
    },
  });

  const onSubmit = (values) => {
    updateSettings.mutate({ sales: values });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Sales</CardTitle>
          <CardDescription>Checkout defaults for walk-in customers and payment method.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="allowWalkInCustomer">Allow walk-in customers</Label>
            </div>
            <Controller
              name="allowWalkInCustomer"
              control={control}
              render={({ field }) => (
                <Switch
                  id="allowWalkInCustomer"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="space-y-2 sm:max-w-xs">
            <Label>Default payment method</Label>
            <Controller
              name="defaultPaymentMethod"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    {SALE_PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.defaultPaymentMethod && (
              <p className="text-sm text-destructive">{errors.defaultPaymentMethod.message}</p>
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