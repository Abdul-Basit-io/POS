/**
 * Category validation schemas - mirrors backend Zod validation exactly.
 * 
 * Backend validation files referenced:
 * - backend/src/validations/category.validation.js
 * 
 * Rules match backend:
 * - name: 1-100 chars, trimmed, required
 * - status: 'active' | 'inactive', optional (default: 'active')
 * - store: ObjectId format, optional (admin only)
 */

import { z } from 'zod'

/**
 * ObjectId validation - matches backend regex exactly
 */
const objectIdRegex = /^[0-9a-fA-F]{24}$/
const objectIdSchema = z
  .string()
  .regex(objectIdRegex, { message: 'Invalid ID format.' })

/**
 * Create Category Schema
 * 
 * Used for: POST /api/category
 */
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
  // Only for admin - store_owner requests ignore this field
  store: objectIdSchema.optional(),
})

/**
 * Update Category Schema
 * 
 * Used for: PATCH /api/category/:id
 * At least one field must be provided
 */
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
  })

/**
 * Category search/filter schema
 * 
 * Used for: GET /api/category query params
 */
export const categoryFilterSchema = z.object({
  search: z.string().trim().optional(),
  status: z
    .enum(['active', 'inactive'], {
      errorMap: () => ({ message: 'Status must be either active or inactive.' }),
    })
    .optional(),
  store: objectIdSchema.optional(),
  page: z.string().regex(/^\d+$/, { message: 'Page must be a positive integer.' }).optional(),
  limit: z.string().regex(/^\d+$/, { message: 'Limit must be a positive integer.' }).optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
})
