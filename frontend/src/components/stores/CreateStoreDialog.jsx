import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { createStoreSchema } from "../../schemas/storeSchemas";
import { useCreateStore } from "../../hooks/useStoreMutations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

export function CreateStoreDialog() {
  const [open, setOpen] = useState(false);
  const createStore = useCreateStore();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(createStoreSchema) });

  const onSubmit = async (formData) => {
    try {
      const result = await createStore.mutateAsync(formData);
      // Backend returns 201 even if the invite email failed to send — this
      // is the one case where success and a warning coexist, so it needs
      // its own toast variant rather than a flat success/error branch.
      if (result.inviteEmailSent) {
        toast.success(result.message);
      } else {
        toast.error(result.message, { duration: 6000 });
      }
      reset();
      setOpen(false);
    } catch (error) {
      const message = error.response?.data?.message;
      if (error.response?.status === 409) {
        toast.error(message || "A user with this email already exists.");
      } else {
        toast.error(message || "Failed to create store. Please try again.");
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="gap-2" />}>
        <Plus className="h-4 w-4" />
        New Store
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Store</DialogTitle>
          <DialogDescription>
            This creates the store and invites the owner by email to set their password.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="storeName">Store Name</Label>
            <Input id="storeName" {...register("storeName")} aria-invalid={!!errors.storeName} />
            {errors.storeName && <p className="text-sm text-destructive">{errors.storeName.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerName">Owner Name</Label>
            <Input id="ownerName" {...register("ownerName")} aria-invalid={!!errors.ownerName} />
            {errors.ownerName && <p className="text-sm text-destructive">{errors.ownerName.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerEmail">Owner Email</Label>
            <Input
              id="ownerEmail"
              type="email"
              {...register("ownerEmail")}
              aria-invalid={!!errors.ownerEmail}
            />
            {errors.ownerEmail && <p className="text-sm text-destructive">{errors.ownerEmail.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input id="phone" {...register("phone")} aria-invalid={!!errors.phone} />
            {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address (optional)</Label>
            <Textarea id="address" rows={2} {...register("address")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createStore.isPending}>
              {createStore.isPending ? "Creating..." : "Create Store"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}