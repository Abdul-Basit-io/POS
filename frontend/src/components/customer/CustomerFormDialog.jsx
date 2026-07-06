import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import {
  createCustomerSchema,
  buildCreateCustomerSchema,
  updateCustomerSchema,
} from "../../schemas/customerSchema";
import { useCreateCustomer, useUpdateCustomer } from "../../hooks/useCustomerMutations";
import { useAuth } from "../../hooks/useAuth";
import { useStoresList } from "../../hooks/useStoresList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/ui/phone-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

// Handles both create and edit — the field set is identical between the two
// (unlike Inventory's Opening Stock / Adjustment split, which are genuinely
// different operations), so one dialog covers both modes.
export function CustomerFormDialog({ open, onOpenChange, mode, customer }) {
  const isEdit = mode === "edit";
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // Only needed for the admin-on-create store picker; harmless to call
  // unconditionally since useStoresList caches its result.
  const { data: stores } = useStoresList();

  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const mutation = isEdit ? updateCustomer : createCustomer;

  const schema = isEdit ? updateCustomerSchema : buildCreateCustomerSchema(isAdmin);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  // Reset on every open — seeds edit values, clears for create. Doing this
  // on `open` (not `customer`) avoids stale values if the dialog is reused
  // for a different row without fully unmounting.
  useEffect(() => {
    if (!open) return;
    reset(
      isEdit
        ? {
            name: customer?.name,
            phone: customer?.phone,
            email: customer?.email || "",
            address: customer?.address || "",
            notes: customer?.notes || "",
          }
        : { name: "", phone: "", email: "", address: "", notes: "", store: "" }
    );
  }, [open, isEdit, customer, reset]);

  const onSubmit = async (formData) => {
    try {
      if (isEdit) {
        await updateCustomer.mutateAsync({ id: customer._id, ...formData });
        toast.success("Customer updated successfully");
      } else {
        await createCustomer.mutateAsync(formData);
        toast.success("Customer created successfully");
      }
      reset();
      onOpenChange(false);
    } catch (error) {
      // Backend returns 409 specifically when a customer with this phone
      // already exists in the store — surface that exact reason.
      toast.error(error.response?.data?.message || "Failed to save customer.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Customer" : "New Customer"}</DialogTitle>
          <DialogDescription>
            {isEdit ? `Update details for "${customer?.name}".` : "Add a new customer record."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} aria-invalid={!!errors.name} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            {/* Controller, not register() — PhoneInput is a controlled
                component (masks/formats as you type and reports back a
                normalized E.164 string), so react-hook-form needs to drive
                its value/onChange directly rather than spreading ref-based
                register() props onto it. */}
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <PhoneInput id="phone" aria-invalid={!!errors.phone} {...field} />
              )}
            />
            {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email (optional)</Label>
            <Input id="email" type="email" {...register("email")} aria-invalid={!!errors.email} />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address (optional)</Label>
            <Textarea id="address" rows={2} {...register("address")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" rows={2} {...register("notes")} />
          </div>

          {!isEdit && isAdmin && (
            <div className="space-y-2">
              <Label htmlFor="store">Store</Label>
              <Select value={watch("store") || ""} onValueChange={(v) => setValue("store", v)}>
                <SelectTrigger id="store" aria-invalid={!!errors.store}>
                  <SelectValue placeholder="Select a store" />
                </SelectTrigger>
                <SelectContent>
                  {stores?.map((store) => (
                    <SelectItem key={store._id} value={store._id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.store && <p className="text-sm text-destructive">{errors.store.message}</p>}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}