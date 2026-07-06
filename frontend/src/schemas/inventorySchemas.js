import { z } from "zod";

const positiveNumber = (label) =>
  z.coerce.number({ invalid_type_error: `${label} must be a number` }).gt(0, `${label} must be greater than zero`);

export const openingStockSchema = z.object({
  quantity: positiveNumber("Quantity"),
  reason: z.string().trim().max(500).optional(),
});

export const adjustmentSchema = z.object({
  newStock: z.coerce
    .number({ invalid_type_error: "New stock must be a number" })
    .min(0, "New stock cannot be negative"),
  reason: z.string().trim().max(500).optional(),
});