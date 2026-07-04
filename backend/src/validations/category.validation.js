import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z
  .string()
  .regex(objectIdRegex, { message: 'Invalid id format.' });

// POST /categories
export const createCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required.' })
    .trim()
    .min(1, { message: 'Category name cannot be empty.' })
    .max(100, { message: 'Category name cannot exceed 100 characters.' }),
  status: z
    .enum(['active', 'inactive'], {
      errorMap: () => ({ message: 'Status must be either active or inactive.' }),
    })
    .optional(),
  // Only relevant when an admin creates a category on behalf of a specific store.
  // store_owner requests ignore this field entirely (their store is resolved via attachStoreScope).
  store: objectIdSchema.optional(),
});

// PATCH /categories/:id
export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { message: 'Category name cannot be empty.' })
      .max(100, { message: 'Category name cannot exceed 100 characters.' })
      .optional(),
    status: z
      .enum(['active', 'inactive'], {
        errorMap: () => ({ message: 'Status must be either active or inactive.' }),
      })
      .optional(),
  })
  .refine((data) => data.name !== undefined || data.status !== undefined, {
    message: 'At least one field (name or status) must be provided to update.',
  });

// GET /categories/:id, PATCH /categories/:id, DELETE /categories/:id
export const categoryIdParamSchema = z.object({
  id: objectIdSchema,
});

// GET /categories
export const getCategoriesQuerySchema = z.object({
  search: z.string().trim().optional(),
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