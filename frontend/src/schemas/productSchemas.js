import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid selection");

// Coerces string inputs from <Input type="number"> into actual numbers,
// mirroring the backend's z.coerce.number() pattern exactly.
const nonNegativeNumber = (label) =>
  z.coerce.number({ invalid_type_error: `${label} must be a number` }).min(0, `${label} cannot be negative`);

const baseFields = {
  name: z.string().trim().min(1, "Product name cannot be empty").max(150, "Cannot exceed 150 characters"),
  image: z.string().trim().optional().or(z.literal("")),
  category: objectId,
  currentStock: nonNegativeNumber("Current stock"),
  minimumStock: nonNegativeNumber("Minimum stock").optional(),
  purchasePrice: nonNegativeNumber("Purchase price"),
  salePrice: nonNegativeNumber("Sale price"),
  store: objectId.optional(), // admin-only, on create
};

// Mirrors the backend model's cross-field validator: salePrice >= purchasePrice.
// Doing this on the frontend too means the user sees the error before
// submitting, not after a round trip.
const priceRefinement = (schema) =>
  schema.refine((data) => data.salePrice === undefined || data.purchasePrice === undefined || data.salePrice >= data.purchasePrice, {
    message: "Sale price must be greater than or equal to purchase price",
    path: ["salePrice"],
  });

export const createProductSchema = priceRefinement(z.object(baseFields));

export const updateProductSchema = priceRefinement(
  z
    .object({
      name: baseFields.name.optional(),
      image: baseFields.image,
      category: baseFields.category.optional(),
      currentStock: baseFields.currentStock.optional(),
      minimumStock: baseFields.minimumStock,
      purchasePrice: baseFields.purchasePrice.optional(),
      salePrice: baseFields.salePrice.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided to update",
    })
);