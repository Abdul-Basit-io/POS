import { z } from "zod";

export const createStoreSchema = z.object({
  storeName: z
    .string({ required_error: "Store name is required" })
    .trim()
    .min(2, "Store name must be at least 2 characters")
    .max(100, "Store name cannot exceed 100 characters"),
  ownerName: z
    .string({ required_error: "Owner name is required" })
    .trim()
    .min(2, "Owner name must be at least 2 characters")
    .max(100, "Owner name cannot exceed 100 characters"),
  ownerEmail: z
    .string({ required_error: "Owner email is required" })
    .trim()
    .email("Invalid email format")
    .toLowerCase(),
  address: z.string().optional(),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[\+\d\s\-]{7,15}$/.test(val),
      { message: "Invalid phone number format" }
    ),
});

export const updateStoreStatusSchema = z.object({
  status: z.enum(["active", "inactive"], {
    required_error: "Status is required",
    invalid_type_error: "Status must be 'active' or 'inactive'",
  }),
});

export const resendInviteSchema = z.object({
  email: z.string().trim().email("Invalid email format").toLowerCase(),
});

export const storeIdParamSchema = z.object({
  id: z
    .string({ required_error: "Store ID is required" })
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});
