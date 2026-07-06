import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { adjustmentSchema } from "../../schemas/inventorySchemas";
import { useStockAdjustment } from "../../hooks/useInventoryMutations";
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

export function StockAdjustmentDialog({ open, onOpenChange, product }) {
  const stockAdjustment = useStockAdjustment();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(adjustmentSchema) });

  const onSubmit = async (formData) => {
    try {
      await stockAdjustment.mutateAsync({ productId: product._id, ...formData });
      toast.success("Stock adjustment recorded successfully");
      reset();
      onOpenChange(false);
    } catch (error) {
      // Backend returns 400 specifically when newStock equals the current
      // stock (no-op adjustment) — surface that exact reason.
      toast.error(error.response?.data?.message || "Failed to record adjustment.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust Stock</DialogTitle>
          <DialogDescription>
            Current stock for "{product?.name}" is {product?.currentStock}. Enter the corrected value.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="newStock">New Stock</Label>
            <Input id="newStock" type="number" {...register("newStock")} aria-invalid={!!errors.newStock} />
            {errors.newStock && <p className="text-sm text-destructive">{errors.newStock.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Textarea id="reason" rows={2} placeholder="e.g. Physical recount, write-off" {...register("reason")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={stockAdjustment.isPending}>
              {stockAdjustment.isPending ? "Saving..." : "Save Adjustment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}