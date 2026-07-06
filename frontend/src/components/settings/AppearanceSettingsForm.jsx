import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { appearanceSchema } from "@/schemas/settingsSchema";
import { useUpdateSettings } from "../../hooks/useSettings";

// NOTE: this is the store's *saved preference* on the Settings document —
// separate from ThemeContext/useTheme's locally-persisted toggle used
// elsewhere in the app shell. They aren't wired together here; that's a
// product decision (should Settings' saved theme actually drive the app's
// live theme?) worth confirming before connecting them.
export default function AppearanceSettingsForm({ settings, storeId }) {
  const updateSettings = useUpdateSettings(storeId);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(appearanceSchema),
    mode: "onBlur",
    defaultValues: {
      theme: settings.appearance?.theme ?? "light",
    },
  });

  const onSubmit = (values) => {
    updateSettings.mutate({ appearance: values });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>The store's saved theme preference.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:max-w-xs">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Controller
              name="theme"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.theme && <p className="text-sm text-destructive">{errors.theme.message}</p>}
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