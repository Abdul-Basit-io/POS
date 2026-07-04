import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z
  .string()
  .regex(objectIdRegex, { message: 'Invalid id format.' });

// Accepts numbers or numeric strings from the client and coerces to a JS number.
const nonNegativeNumber = (fieldLabel) =>
  z.coerce
    .number({ invalid_type_error: `${fieldLabel} must be a number.` })
    .min(0, { message: `${fieldLabel} cannot be negative.` });

// POST /products
// Note: `sku` is intentionally not part of this schema — it's system-generated.
// If a client sends one, Zod silently strips it since it's an unrecognized key.
export const createProductSchema = z.object({
  name: z
    .string({ required_error: 'Product name is required.' })
    .trim()
    .min(1, { message: 'Product name cannot be empty.' })
    .max(150, { message: 'Product name cannot exceed 150 characters.' }),
  image: z.string().trim().optional(),
  category: objectIdSchema,
  currentStock: nonNegativeNumber('Current stock'),
  minimumStock: nonNegativeNumber('Minimum stock').optional(),
  purchasePrice: nonNegativeNumber('Purchase price'),
  salePrice: nonNegativeNumber('Sale price'),
  status: z
    .enum(['active', 'inactive'], {
      errorMap: () => ({ message: 'Status must be either active or inactive.' }),
    })
    .optional(),
  // Admin-only convenience — ignored for store_owner requests by the controller.
  store: objectIdSchema.optional(),
});

// PATCH /products/:id
export const updateProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { message: 'Product name cannot be empty.' })
      .max(150, { message: 'Product name cannot exceed 150 characters.' })
      .optional(),
    image: z.string().trim().optional(),
    category: objectIdSchema.optional(),
    currentStock: nonNegativeNumber('Current stock').optional(),
    minimumStock: nonNegativeNumber('Minimum stock').optional(),
    purchasePrice: nonNegativeNumber('Purchase price').optional(),
    salePrice: nonNegativeNumber('Sale price').optional(),
    status: z
      .enum(['active', 'inactive'], {
        errorMap: () => ({ message: 'Status must be either active or inactive.' }),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
  });

// GET /products/:id, PATCH /products/:id, DELETE /products/:id
export const productIdParamSchema = z.object({
  id: objectIdSchema,
});

// GET /products
export const getProductsQuerySchema = z.object({
  search: z.string().trim().optional(), // matches against name or sku
  category: objectIdSchema.optional(),
  status: z
    .enum(['active', 'inactive'], {
      errorMap: () => ({ message: 'Status must be either active or inactive.' }),
    })
    .optional(),
  store: objectIdSchema.optional(), // admin-only filter; ignored for store_owner
  page: z
    .string()
    .regex(/^\d+$/, { message: 'Page must be a positive integer.' })
    .optional(),
  limit: z
    .string()
    .regex(/^\d+$/, { message: 'Limit must be a positive integer.' })
    .optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});