import { z } from "zod";

export const SALE_PAYMENT_METHODS = ["cash", "card", "bank_transfer", "mobile_wallet", "mixed"];
export const SALE_PAYMENT_STATUSES = ["paid", "partial", "unpaid"];

// productName/sku/availableStock are UI-only convenience fields (display +
// stock guard) — CreateSalePage strips them before hitting the API, since
// createSaleSchema on the backend only accepts product/quantity/salePrice/
// discount/tax per item.
const saleItemSchema = z.object({
  product: z.string().min(1, "Product is required."),
  productName: z.string(),
  sku: z.string(),
  quantity: z
    .number({ invalid_type_error: "Quantity is required." })
    .positive("Quantity must be greater than zero."),
  salePrice: z.number({ invalid_type_error: "Price is required." }).positive("Price must be greater than zero."),
  availableStock: z.number(),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
});

const baseCreateSaleSchema = z.object({
  customer: z.string().nullable().optional(),
  items: z.array(saleItemSchema).min(1, "Add at least one product to the sale."),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  paymentMethod: z.enum(SALE_PAYMENT_METHODS, { errorMap: () => ({ message: "Select a payment method." }) }),
  paymentStatus: z.enum(SALE_PAYMENT_STATUSES, { errorMap: () => ({ message: "Select a payment status." }) }),
  amountPaid: z.number().min(0).default(0),
  notes: z.string().max(1000).optional().default(""),
});

// Same build-function pattern as buildCreateCustomerSchema(isAdmin) — admin
// must pick a store, store_owner is scoped automatically server-side.
export const buildCreateSaleSchema = (isAdmin) => {
  const schema = isAdmin
    ? baseCreateSaleSchema.extend({
        store: z.string({ required_error: "Store is required." }).min(1, "Store is required."),
      })
    : baseCreateSaleSchema;

  // Client-side stock guard only — the backend re-validates authoritatively
  // inside createSale's transaction regardless.
  return schema.superRefine((data, ctx) => {
    data.items.forEach((item, index) => {
      if (item.quantity > item.availableStock) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Only ${item.availableStock} in stock.`,
          path: ["items", index, "quantity"],
        });
      }
    });
  });
};