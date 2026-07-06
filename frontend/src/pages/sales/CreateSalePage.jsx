import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { useAuth } from "../../hooks/useAuth";
import { useStoresList } from "../../hooks/useStoresList";
import { useCustomersList } from "../../hooks/useCustomersList";
import { useCreateSale } from "../../hooks/useSaleMutations";
import {
  buildCreateSaleSchema,
  SALE_PAYMENT_METHODS,
  SALE_PAYMENT_STATUSES,
} from "../../schemas/saleSchema";
import { ProductPicker } from "../../components/sales/ProductPicker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Trash2, ShoppingCart } from "lucide-react";
import { formatCurrency } from "../../lib/formatters";

const paymentMethodLabels = {
  cash: "Cash",
  card: "Card",
  bank_transfer: "Bank Transfer",
  mobile_wallet: "Mobile Wallet",
  mixed: "Mixed",
};

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export default function CreateSalePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();

  // Admin must pick a store before the product catalog / customer list can
  // load — identical reasoning to ProductFormDialog's needsStoreFirst.
  const [selectedStore, setSelectedStore] = useState("");
  const { data: stores } = useStoresList();
  const { data: customers } = useCustomersList(isAdmin ? selectedStore : undefined, {
    enabled: !isAdmin || !!selectedStore,
  });

  const createSale = useCreateSale();

  // Rebuilt only if the admin/store_owner-ness of the logged in user
  // changes, which in practice never happens mid-session.
  const schema = useMemo(() => buildCreateSaleSchema(isAdmin), [isAdmin]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      customer: null,
      items: [],
      discount: 0,
      tax: 0,
      paymentMethod: undefined,
      paymentStatus: undefined,
      amountPaid: 0,
      notes: "",
    },
  });

  const { fields, append, remove, update } = useFieldArray({ control, name: "items" });

  const items = watch("items");
  const discount = Number(watch("discount")) || 0;
  const tax = Number(watch("tax")) || 0;
  const amountPaid = Number(watch("amountPaid")) || 0;
  const customerValue = watch("customer");

  const handleStoreChange = (value) => {
    setSelectedStore(value);
    setValue("store", value, { shouldValidate: true });
    // The cart and customer were built against the previous store's catalog
    // — neither is valid for the new one, so both reset rather than being
    // silently carried over and rejected by the backend later.
    setValue("customer", null);
    if (fields.length > 0) {
      reset({ ...watch(), store: value, customer: null, items: [] });
      toast("Store changed — cart was cleared.", { icon: "🛒" });
    }
  };

  const addProduct = (product) => {
    const existingIndex = fields.findIndex((f) => f.product === product._id);

    if (existingIndex !== -1) {
      const existing = fields[existingIndex];
      const nextQty = existing.quantity + 1;
      if (nextQty > product.currentStock) {
        toast.error(`Only ${product.currentStock} in stock for "${product.name}".`);
        return;
      }
      update(existingIndex, { ...existing, quantity: nextQty });
      return;
    }

    append({
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantity: 1,
      salePrice: product.salePrice,
      availableStock: product.currentStock,
      discount: 0,
      tax: 0,
    });
  };

  const itemsSubtotal = round2(
    items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.salePrice) || 0), 0)
  );
  // Mirrors the backend: grandTotal must include every line's own
  // discount/tax, not just the order-level discount/tax fields below —
  // otherwise the per-line "Total" column never adds up to this number.
  const itemsDiscountTotal = round2(items.reduce((sum, item) => sum + (Number(item.discount) || 0), 0));
  const itemsTaxTotal = round2(items.reduce((sum, item) => sum + (Number(item.tax) || 0), 0));
  const totalDiscount = round2(discount + itemsDiscountTotal);
  const totalTax = round2(tax + itemsTaxTotal);
  const grandTotal = round2(Math.max(itemsSubtotal - totalDiscount + totalTax, 0));
  const amountDue = round2(Math.max(grandTotal - amountPaid, 0));

  // Any line qty currently exceeding the stock snapshot taken when it was
  // added (e.g. the user bumped the number by hand instead of re-searching).
  // The backend will reject this with a 409 anyway, but catching it client
  // side means the cashier sees it before hitting submit, not after.
  const hasStockOverage = items.some(
    (item) => Number(item.quantity) > Number(item.availableStock)
  );

  const needsStoreFirst = isAdmin && !selectedStore;

  const onInvalid = () => toast.error("Please check the highlighted fields.");

  const onSubmit = async (formData) => {
    if (hasStockOverage) {
      toast.error("One or more items exceed available stock. Adjust quantities before completing the sale.");
      return;
    }

    // Strip the UI-only convenience fields (productName, sku, availableStock)
    // before hitting the API — createSaleSchema server-side only accepts
    // product/quantity/salePrice/discount/tax per item.
    const payload = {
      ...formData,
      items: formData.items.map(({ product, quantity, salePrice, discount, tax }) => ({
        product,
        quantity,
        salePrice,
        discount,
        tax,
      })),
    };
    if (!payload.customer) delete payload.customer;

    try {
      const { sale } = await createSale.mutateAsync(payload);
      toast.success(`Sale ${sale.invoiceNumber} created`);
      navigate(`/sales/${sale._id}`);
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message;

      if (status === 409) {
        toast.error(message || "Insufficient stock for one or more items.");
      } else if (status === 404) {
        toast.error(message || "A product or customer in this sale was not found.");
      } else if (status === 403) {
        toast.error(message || "A product in this sale does not belong to the selected store.");
      } else if (status === 400) {
        toast.error(message || "Please check the sale details.");
      } else {
        toast.error(message || "Failed to create sale.");
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/sales")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">New Sale</h1>
          <p className="text-sm text-muted-foreground">Ring up a sale and update stock automatically</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Store</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedStore} onValueChange={handleStoreChange}>
                  <SelectTrigger>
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
                {errors.store && <p className="mt-2 text-sm text-destructive">{errors.store.message}</p>}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ProductPicker
                storeId={isAdmin ? selectedStore : undefined}
                disabled={needsStoreFirst}
                onSelect={addProduct}
              />

              {fields.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-md border border-dashed p-8 text-center">
                  <ShoppingCart className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {needsStoreFirst ? "Select a store to start adding products." : "Cart is empty — search above to add products."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead className="w-24 text-right">Qty</TableHead>
                        <TableHead className="w-28 text-right">Price</TableHead>
                        <TableHead className="w-24 text-right">Discount</TableHead>
                        <TableHead className="w-24 text-right">Tax</TableHead>
                        <TableHead className="w-28 text-right">Total</TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.map((field, index) => {
                        const qty = Number(items[index]?.quantity) || 0;
                        const price = Number(items[index]?.salePrice) || 0;
                        const lineDiscount = Number(items[index]?.discount) || 0;
                        const lineTax = Number(items[index]?.tax) || 0;
                        const lineTotal = round2(qty * price - lineDiscount + lineTax);
                        const itemErrors = errors.items?.[index];
                        const availableStock = Number(items[index]?.availableStock) || 0;
                        const exceedsStock = qty > availableStock;

                        return (
                          <TableRow key={field.id}>
                            <TableCell>
                              <p className="font-medium">{field.productName}</p>
                              <p className="text-xs text-muted-foreground">
                                {field.sku} · {field.availableStock} in stock
                              </p>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={1}
                                max={availableStock}
                                className="text-right"
                                aria-invalid={!!itemErrors?.quantity || exceedsStock}
                                {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                              />
                              {itemErrors?.quantity && (
                                <p className="mt-1 text-xs text-destructive">{itemErrors.quantity.message}</p>
                              )}
                              {!itemErrors?.quantity && exceedsStock && (
                                <p className="mt-1 text-xs text-destructive">
                                  Only {availableStock} in stock.
                                </p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                className="text-right"
                                aria-invalid={!!itemErrors?.salePrice}
                                {...register(`items.${index}.salePrice`, { valueAsNumber: true })}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                className="text-right"
                                {...register(`items.${index}.discount`, { valueAsNumber: true })}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                className="text-right"
                                {...register(`items.${index}.tax`, { valueAsNumber: true })}
                              />
                            </TableCell>
                            <TableCell className="text-right font-medium">{formatCurrency(lineTotal)}</TableCell>
                            <TableCell>
                              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              {errors.items?.message && <p className="text-sm text-destructive">{errors.items.message}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea rows={3} placeholder="Add a note about this sale..." {...register("notes")} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Customer</CardTitle>
            </CardHeader>
            <CardContent>
              <Select
                value={customerValue || "none"}
                onValueChange={(value) => setValue("customer", value === "none" ? null : value)}
                disabled={needsStoreFirst}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Walk-in customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Walk-in customer</SelectItem>
                  {customers?.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.name} {c.phone ? `· ${c.phone}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select
                  value={watch("paymentMethod")}
                  onValueChange={(value) => setValue("paymentMethod", value, { shouldValidate: true })}
                >
                  <SelectTrigger aria-invalid={!!errors.paymentMethod}>
                    <SelectValue placeholder="Select a method" />
                  </SelectTrigger>
                  <SelectContent>
                    {SALE_PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {paymentMethodLabels[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.paymentMethod && (
                  <p className="text-sm text-destructive">{errors.paymentMethod.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Payment Status</Label>
                <Select
                  value={watch("paymentStatus")}
                  onValueChange={(value) => setValue("paymentStatus", value, { shouldValidate: true })}
                >
                  <SelectTrigger aria-invalid={!!errors.paymentStatus}>
                    <SelectValue placeholder="Select a status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                  </SelectContent>
                </Select>
                {errors.paymentStatus && (
                  <p className="text-sm text-destructive">{errors.paymentStatus.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Amount Paid</Label>
                <Input type="number" step="0.01" {...register("amountPaid", { valueAsNumber: true })} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(itemsSubtotal)}</span>
              </div>

              <div className="flex items-center justify-between gap-2 text-sm">
                <Label htmlFor="discount" className="text-muted-foreground">
                  Discount
                </Label>
                <Input
                  id="discount"
                  type="number"
                  step="0.01"
                  className="w-28 text-right"
                  {...register("discount", { valueAsNumber: true })}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-sm">
                <Label htmlFor="tax" className="text-muted-foreground">
                  Tax
                </Label>
                <Input
                  id="tax"
                  type="number"
                  step="0.01"
                  className="w-28 text-right"
                  {...register("tax", { valueAsNumber: true })}
                />
              </div>

              {(itemsDiscountTotal > 0 || itemsTaxTotal > 0) && (
                <p className="text-xs text-muted-foreground">
                  Includes {formatCurrency(itemsDiscountTotal)} in line-item discounts and{" "}
                  {formatCurrency(itemsTaxTotal)} in line-item tax.
                </p>
              )}

              <div className="flex justify-between border-t pt-3 text-base font-semibold">
                <span>Grand Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount Due</span>
                <span className={amountDue > 0 ? "font-medium text-amber-600" : ""}>
                  {formatCurrency(amountDue)}
                </span>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting || createSale.isPending || fields.length === 0 || hasStockOverage}
              >
                {createSale.isPending
                  ? "Creating Sale..."
                  : hasStockOverage
                  ? "Fix stock issues to continue"
                  : "Complete Sale"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}