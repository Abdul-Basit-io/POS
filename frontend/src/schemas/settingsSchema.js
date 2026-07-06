import { z } from "zod";

// Mirrors backend's SALE_PAYMENT_METHODS from sale.model.js. If the backend
// list changes, this must be updated to match — it is not derived
// automatically since the frontend has no access to backend model files at
// build time.
export const SALE_PAYMENT_METHODS = ["cash", "card", "bank_transfer", "mobile_wallet", "mixed"];

// Each group below mirrors its backend counterpart in settings.validation.js
// field-for-field, including .strict() — this catches a stray/renamed field
// client-side (e.g. a typo'd key from a future edit) before it ever reaches
// the network, instead of silently being dropped by the backend's own
// .strict() rejection.

export const generalSchema = z
  .object({
    storeName: z.string().trim().max(150, "Store name cannot exceed 150 characters").optional(),
    logo: z.string().trim().optional(),
    email: z.string().trim().toLowerCase().email("Invalid email address").optional().or(z.literal("")),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    country: z.string().trim().optional(),
    postalCode: z.string().trim().optional(),
  })
  .strict();

export const businessSchema = z
  .object({
    currency: z.string().trim().min(1, "Currency is required").optional(),
    currencySymbol: z.string().trim().min(1, "Currency symbol is required").optional(),
    timezone: z.string().trim().min(1, "Timezone is required").optional(),
    language: z.string().trim().min(1, "Language is required").optional(),
    dateFormat: z.string().trim().min(1, "Date format is required").optional(),
    timeFormat: z.enum(["12 Hours", "24 Hours"]).optional(),
  })
  .strict();

export const invoiceSchema = z
  .object({
    invoicePrefix: z.string().trim().max(10, "Invoice prefix cannot exceed 10 characters").optional(),
    nextInvoiceNumber: z
      .number({ invalid_type_error: "Next invoice number must be a number" })
      .int("Next invoice number must be a whole number")
      .positive("Next invoice number must be greater than zero")
      .optional(),
    receiptHeader: z.string().trim().optional(),
    receiptFooter: z.string().trim().optional(),
    showLogoOnReceipt: z.boolean().optional(),
    showTaxOnReceipt: z.boolean().optional(),
    showDiscountOnReceipt: z.boolean().optional(),
  })
  .strict();

export const taxSchema = z
  .object({
    enableTax: z.boolean().optional(),
    defaultTaxRate: z
      .number({ invalid_type_error: "Default tax rate must be a number" })
      .min(0, "Default tax rate cannot be negative")
      .max(100, "Default tax rate cannot exceed 100")
      .optional(),
  })
  .strict();

export const inventorySchema = z
  .object({
    lowStockAlert: z
      .number({ invalid_type_error: "Low stock alert must be a number" })
      .min(0, "Low stock alert cannot be negative")
      .optional(),
    allowNegativeStock: z.boolean().optional(),
  })
  .strict();

export const salesSchema = z
  .object({
    allowWalkInCustomer: z.boolean().optional(),
    defaultPaymentMethod: z
      .enum(SALE_PAYMENT_METHODS, {
        errorMap: () => ({
          message: `Default payment method must be one of: ${SALE_PAYMENT_METHODS.join(", ")}`,
        }),
      })
      .optional(),
  })
  .strict();

export const appearanceSchema = z
  .object({
    theme: z.enum(["light", "dark", "system"], {
      errorMap: () => ({ message: "Theme must be light, dark, or system" }),
    }).optional(),
  })
  .strict();

// Full-document schema — not sent to the backend as one payload (each tab
// PATCHes only its own group, matching updateSettingsByStore's per-group
// whitelist behavior), but useful for typing the GET response and for any
// future "review all changes" summary view.
export const settingsSchema = z
  .object({
    general: generalSchema.optional(),
    business: businessSchema.optional(),
    invoice: invoiceSchema.optional(),
    tax: taxSchema.optional(),
    inventory: inventorySchema.optional(),
    sales: salesSchema.optional(),
    appearance: appearanceSchema.optional(),
  })
  .strict();