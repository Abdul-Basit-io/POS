import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { businessSchema } from "@/schemas/settingsSchema";
import { useUpdateSettings } from "../../hooks/useSettings";

export default function BusinessSettingsForm({ settings, storeId }) {
  const updateSettings = useUpdateSettings(storeId);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(businessSchema),
    mode: "onBlur",
    defaultValues: {
      currency: settings.business?.currency ?? "PKR",
      currencySymbol: settings.business?.currencySymbol ?? "Rs",
      timezone: settings.business?.timezone ?? "Asia/Karachi",
      language: settings.business?.language ?? "English",
      dateFormat: settings.business?.dateFormat ?? "DD/MM/YYYY",
      timeFormat: settings.business?.timeFormat ?? "12 Hours",
    },
  });

  const onSubmit = (values) => {
    updateSettings.mutate({ business: values });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Business</CardTitle>
          <CardDescription>Currency, locale, and date/time formatting used across the store.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <Input id="currency" {...register("currency")} />
            {errors.currency && <p className="text-sm text-destructive">{errors.currency.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="currencySymbol">Currency symbol</Label>
            <Input id="currencySymbol" {...register("currencySymbol")} />
            {errors.currencySymbol && (
              <p className="text-sm text-destructive">{errors.currencySymbol.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Input id="timezone" {...register("timezone")} />
            {errors.timezone && <p className="text-sm text-destructive">{errors.timezone.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="language">Language</Label>
            <Input id="language" {...register("language")} />
            {errors.language && <p className="text-sm text-destructive">{errors.language.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dateFormat">Date format</Label>
            <Input id="dateFormat" {...register("dateFormat")} />
            {errors.dateFormat && <p className="text-sm text-destructive">{errors.dateFormat.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Time format</Label>
            <Controller
              name="timeFormat"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select time format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12 Hours">12 Hours</SelectItem>
                    <SelectItem value="24 Hours">24 Hours</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.timeFormat && <p className="text-sm text-destructive">{errors.timeFormat.message}</p>}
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