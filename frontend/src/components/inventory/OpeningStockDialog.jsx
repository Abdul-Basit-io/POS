import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { openingStockSchema } from "../../schemas/inventorySchemas";
import { useOpeningStock } from "../../hooks/useInventoryMutations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function OpeningStockDialog({ open, onOpenChange, product }) {
  const openingStock = useOpeningStock();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(openingStockSchema) });

  const onSubmit = async (formData) => {
    try {
      await openingStock.mutateAsync({ productId: product._id, ...formData });
      toast.success("Opening stock recorded successfully");
      reset();
      onOpenChange(false);
    } catch (error) {
      // Backend returns 409 specifically if opening stock was already
      // recorded for this product — surface that exact reason.
      toast.error(error.response?.data?.message || "Failed to record opening stock.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Opening Stock</DialogTitle>
          <DialogDescription>
            Set the initial stock for "{product?.name}". This can only be done once per product.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input id="quantity" type="number" {...register("quantity")} aria-invalid={!!errors.quantity} />
            {errors.quantity && <p className="text-sm text-destructive">{errors.quantity.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Textarea id="reason" rows={2} {...register("reason")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={openingStock.isPending}>
              {openingStock.isPending ? "Recording..." : "Record Opening Stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}