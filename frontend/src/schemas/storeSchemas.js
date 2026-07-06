import { z } from "zod";

// Mirrors store.validation.js exactly
export const createStoreSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, "Store name must be at least 2 characters")
    .max(100, "Store name cannot exceed 100 characters"),
  ownerName: z
    .string()
    .trim()
    .min(2, "Owner name must be at least 2 characters")
    .max(100, "Owner name cannot exceed 100 characters"),
  ownerEmail: z.string().trim().email("Invalid email format").toLowerCase(),
  address: z.string().optional(),
  phone: z
    .string()
    .optional()
    .refine((val) => !val || /^[\+\d\s\-]{7,15}$/.test(val), {
      message: "Invalid phone number format",
    }),
});