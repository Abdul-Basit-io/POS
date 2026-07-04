import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z.string().regex(objectIdRegex, { message: 'Invalid id format.' });

const MOVEMENT_TYPES = ['purchase', 'sale', 'return', 'damage', 'adjustment', 'opening_stock'];

const positiveNumber = (fieldLabel) =>
  z.coerce
    .number({ invalid_type_error: `${fieldLabel} must be a number.` })
    .gt(0, { message: `${fieldLabel} must be greater than zero.` });

const referenceSchema = z
  .object({
    model: z.string().trim().min(1, { message: 'reference.model cannot be empty.' }),
    id: objectIdSchema,
  })
  .optional();

// POST /inventory/opening-stock
export const openingStockSchema = z.object({
  productId: objectIdSchema,
  quantity: positiveNumber('Quantity'),
  reason: z.string().trim().max(500).optional(),
  reference: referenceSchema,
});

// POST /inventory/adjustment
export const adjustmentSchema = z.object({
  productId: objectIdSchema,
  newStock: z.coerce
    .number({ invalid_type_error: 'newStock must be a number.' })
    .min(0, { message: 'newStock cannot be negative.' }),
  reason: z.string().trim().max(500).optional(),
  reference: referenceSchema,
});

// GET /inventory/product/:productId
export const productIdParamSchema = z.object({
  productId: objectIdSchema,
});

// GET /inventory
export const inventoryHistoryQuerySchema = z.object({
  store: objectIdSchema.optional(), // admin-only filter; ignored for store_owner
  product: objectIdSchema.optional(),
  type: z
    .enum(MOVEMENT_TYPES, {
      errorMap: () => ({ message: `Type must be one of: ${MOVEMENT_TYPES.join(', ')}.` }),
    })
    .optional(),
  startDate: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  endDate: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  page: z.string().regex(/^\d+$/, { message: 'Page must be a positive integer.' }).optional(),
  limit: z.string().regex(/^\d+$/, { message: 'Limit must be a positive integer.' }).optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

// GET /inventory/low-stock
export const lowStockQuerySchema = z.object({
  store: objectIdSchema.optional(), // admin-only filter; ignored for store_owner
  page: z.string().regex(/^\d+$/, { message: 'Page must be a positive integer.' }).optional(),
  limit: z.string().regex(/^\d+$/, { message: 'Limit must be a positive integer.' }).optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});