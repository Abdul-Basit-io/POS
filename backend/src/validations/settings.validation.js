import { z } from 'zod';
import { SALE_PAYMENT_METHODS } from '../models/sale.model.js';

// Every group is optional on PATCH — the client only sends the fields it's
// actually changing. `.strict()` on each group rejects unknown keys instead
// of silently ignoring typos (e.g. `discountOnReceipt` instead of
// `showDiscountOnReceipt`), which matches this project's fail-loud style.

const generalSchema = z
  .object({
    storeName: z.string().trim().max(150, 'Store name cannot exceed 150 characters').optional(),
    logo: z.string().trim().optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Invalid email address')
      .optional()
      .or(z.literal('')),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    country: z.string().trim().optional(),
    postalCode: z.string().trim().optional(),
  })
  .strict();

const businessSchema = z
  .object({
    currency: z.string().trim().min(1).optional(),
    currencySymbol: z.string().trim().min(1).optional(),
    timezone: z.string().trim().min(1).optional(),
    language: z.string().trim().min(1).optional(),
    dateFormat: z.string().trim().min(1).optional(),
    timeFormat: z.enum(['12 Hours', '24 Hours']).optional(),
  })
  .strict();

const invoiceSchema = z
  .object({
    invoicePrefix: z
      .string()
      .trim()
      .max(10, 'Invoice prefix cannot exceed 10 characters')
      .optional(),
    nextInvoiceNumber: z
      .number({ invalid_type_error: 'Next invoice number must be a number' })
      .int()
      .positive('Next invoice number must be greater than zero')
      .optional(),
    receiptHeader: z.string().trim().optional(),
    receiptFooter: z.string().trim().optional(),
    showLogoOnReceipt: z.boolean().optional(),
    showTaxOnReceipt: z.boolean().optional(),
    showDiscountOnReceipt: z.boolean().optional(),
  })
  .strict();

const taxSchema = z
  .object({
    enableTax: z.boolean().optional(),
    defaultTaxRate: z
      .number({ invalid_type_error: 'Default tax rate must be a number' })
      .min(0, 'Default tax rate cannot be negative')
      .max(100, 'Default tax rate cannot exceed 100')
      .optional(),
  })
  .strict();

const inventorySchema = z
  .object({
    lowStockAlert: z
      .number({ invalid_type_error: 'Low stock alert must be a number' })
      .min(0, 'Low stock alert cannot be negative')
      .optional(),
    allowNegativeStock: z.boolean().optional(),
  })
  .strict();

const salesSchema = z
  .object({
    allowWalkInCustomer: z.boolean().optional(),
    defaultPaymentMethod: z
      .enum(SALE_PAYMENT_METHODS, {
        errorMap: () => ({
          message: `Default payment method must be one of: ${SALE_PAYMENT_METHODS.join(', ')}`,
        }),
      })
      .optional(),
  })
  .strict();

const appearanceSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'system'], {
      errorMap: () => ({ message: 'Theme must be light, dark, or system' }),
    }).optional(),
  })
  .strict();

// NOTE: `store`, `createdBy`, `updatedBy` and timestamps are intentionally
// absent from this schema. Even if a client sends them, `.strict()` on the
// top-level object rejects the request outright — this is the validation
// layer's enforcement of the business rule that a Store Owner (or anyone)
// can never reassign settings to another store or rewrite authorship.
export const updateSettingsSchema = z
  .object({
    general: generalSchema.optional(),
    business: businessSchema.optional(),
    invoice: invoiceSchema.optional(),
    tax: taxSchema.optional(),
    inventory: inventorySchema.optional(),
    sales: salesSchema.optional(),
    appearance: appearanceSchema.optional(),
  })
  .strict('Unknown field in settings update payload.');