import { z } from 'zod';
import { isValidPhoneNumber } from 'libphonenumber-js';


const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const phoneRegex = /^[0-9+\-\s()]{7,20}$/;

const objectIdSchema = z.string().regex(objectIdRegex, { message: 'Invalid id format.' });

const phoneSchema = z
  .string({ required_error: 'Phone number is required.' })
  .trim()
  .min(7, { message: 'Phone number must be at least 7 characters.' })
  .max(20, { message: 'Phone number cannot exceed 20 characters.' })
  .refine((val) => {
    try {
      return isValidPhoneNumber(val);
    } catch {
      return false;
    }
  }, {
    message: 'Invalid phone number format. Please include country code (e.g., +1234567890).',
  });

const nameSchema = z
  .string({ required_error: 'Customer name is required.' })
  .trim()
  .min(1, { message: 'Customer name cannot be empty.' })
  .max(150, { message: 'Customer name cannot exceed 150 characters.' });

const emailSchema = z.string().trim().toLowerCase().email({ message: 'Invalid email address.' });

// POST /customers
export const createCustomerSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema.optional(),
  address: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
  status: z
    .enum(['active', 'inactive'], {
      errorMap: () => ({ message: 'Status must be either active or inactive.' }),
    })
    .optional(),
  // Admin-only convenience — ignored for store_owner requests by the controller.
  store: objectIdSchema.optional(),
});

// POST /customers/quick-create — same shape, kept as a separate schema so the
// Sale-screen flow can diverge later (e.g. dropping stricter checks) without
// touching the full Create Customer schema.
export const quickCreateCustomerSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema.optional(),
  store: objectIdSchema.optional(),
});

// PATCH /customers/:id
export const updateCustomerSchema = z
  .object({
    name: nameSchema.optional(),
    phone: phoneSchema.optional(),
    email: emailSchema.optional(),
    address: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(1000).optional(),
    status: z
      .enum(['active', 'inactive'], {
        errorMap: () => ({ message: 'Status must be either active or inactive.' }),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
  });

// GET /customers/:id, PATCH /customers/:id, DELETE /customers/:id
export const customerIdParamSchema = z.object({
  id: objectIdSchema,
});

// GET /customers
export const getCustomersQuerySchema = z.object({
  search: z.string().trim().optional(), // matches name, phone, or email
  status: z
    .enum(['active', 'inactive'], {
      errorMap: () => ({ message: 'Status must be either active or inactive.' }),
    })
    .optional(),
  store: objectIdSchema.optional(), // admin-only filter; ignored for store_owner
  startDate: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  endDate: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  page: z.string().regex(/^\d+$/, { message: 'Page must be a positive integer.' }).optional(),
  limit: z.string().regex(/^\d+$/, { message: 'Limit must be a positive integer.' }).optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

// GET /customers/search — lightweight typeahead lookup for the Sale screen.
// At least one of phone/name/email must be provided.
export const searchCustomersQuerySchema = z
  .object({
    phone: z.string().trim().optional(),
    name: z.string().trim().optional(),
    email: z.string().trim().optional(),
    store: objectIdSchema.optional(), // admin-only filter; ignored for store_owner
  })
  .refine((data) => data.phone || data.name || data.email, {
    message: 'At least one of phone, name, or email is required to search.',
  });