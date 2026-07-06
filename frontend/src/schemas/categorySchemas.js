import { z } from "zod";

// Mirrors category.validation.js exactly
export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name cannot be empty")
    .max(100, "Category name cannot exceed 100 characters"),
  status: z.enum(["active", "inactive"]).optional(),
  // Only rendered/sent when the logged-in user is admin — ignored by the
  // backend for store_owner requests regardless, since attachStoreScope
  // resolves their store server-side.
  store: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid store").optional(),
});

export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Category name cannot be empty")
      .max(100, "Category name cannot exceed 100 characters")
      .optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .refine((data) => data.name !== undefined || data.status !== undefined, {
    message: "At least one field must be provided to update.",
  });