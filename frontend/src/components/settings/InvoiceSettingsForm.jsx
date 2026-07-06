import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { invoiceSchema } from "@/schemas/settingsSchema";
import { useUpdateSettings } from "../../hooks/useSettings";

export default function InvoiceSettingsForm({ settings, storeId }) {
  const updateSettings = useUpdateSettings(storeId);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(invoiceSchema),
    mode: "onBlur",
    defaultValues: {
      invoicePrefix: settings.invoice?.invoicePrefix ?? "INV",
      nextInvoiceNumber: settings.invoice?.nextInvoiceNumber ?? 1,
      receiptHeader: settings.invoice?.receiptHeader ?? "",
      receiptFooter: settings.invoice?.receiptFooter ?? "",
      showLogoOnReceipt: settings.invoice?.showLogoOnReceipt ?? true,
      showTaxOnReceipt: settings.invoice?.showTaxOnReceipt ?? true,
      showDiscountOnReceipt: settings.invoice?.showDiscountOnReceipt ?? true,
    },
  });

  const onSubmit = (values) => {
    updateSettings.mutate({
      invoice: { ...values, nextInvoiceNumber: Number(values.nextInvoiceNumber) },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Invoice</CardTitle>
          <CardDescription>Invoice numbering and what shows on printed receipts.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="invoicePrefix">Invoice prefix</Label>
            <Input id="invoicePrefix" maxLength={10} {...register("invoicePrefix")} />
            {errors.invoicePrefix && (
              <p className="text-sm text-destructive">{errors.invoicePrefix.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="nextInvoiceNumber">Next invoice number</Label>
            <Input
              id="nextInvoiceNumber"
              type="number"
              min={1}
              step={1}
              {...register("nextInvoiceNumber", { valueAsNumber: true })}
            />
            {errors.nextInvoiceNumber && (
              <p className="text-sm text-destructive">{errors.nextInvoiceNumber.message}</p>
            )}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="receiptHeader">Receipt header</Label>
            <Input id="receiptHeader" {...register("receiptHeader")} />
            {errors.receiptHeader && (
              <p className="text-sm text-destructive">{errors.receiptHeader.message}</p>
            )}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="receiptFooter">Receipt footer</Label>
            <Input id="receiptFooter" {...register("receiptFooter")} />
            {errors.receiptFooter && (
              <p className="text-sm text-destructive">{errors.receiptFooter.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <div>
              <Label htmlFor="showLogoOnReceipt">Show logo on receipt</Label>
            </div>
            <Controller
              name="showLogoOnReceipt"
              control={control}
              render={({ field }) => (
                <Switch id="showLogoOnReceipt" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <div>
              <Label htmlFor="showTaxOnReceipt">Show tax on receipt</Label>
            </div>
            <Controller
              name="showTaxOnReceipt"
              control={control}
              render={({ field }) => (
                <Switch id="showTaxOnReceipt" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <div>
              <Label htmlFor="showDiscountOnReceipt">Show discount on receipt</Label>
            </div>
            <Controller
              name="showDiscountOnReceipt"
              control={control}
              render={({ field }) => (
                <Switch
                  id="showDiscountOnReceipt"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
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