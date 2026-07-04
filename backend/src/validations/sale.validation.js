import { z } from 'zod';
import { SALE_PAYMENT_METHODS, SALE_PAYMENT_STATUSES } from '../models/sale.model.js';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid ObjectId');

const saleItemSchema = z.object({
  product: objectId,
  quantity: z.number().positive(),
  // Optional override — if omitted, the controller snapshots the product's
  // current salePrice. Sent explicitly when the cashier applies a manual price.
  salePrice: z.number().positive().optional(),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
});

export const createSaleSchema = z.object({
  store: objectId.optional(), // required only for admin; store_owner is scoped automatically
  customer: objectId.nullable().optional(),
  items: z.array(saleItemSchema).min(1, 'A sale must contain at least one item.'),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  paymentMethod: z.enum(SALE_PAYMENT_METHODS),
  paymentStatus: z.enum(SALE_PAYMENT_STATUSES),
  amountPaid: z.number().min(0).default(0),
  notes: z.string().max(1000).optional().default(''),
});

export const updateSaleNotesSchema = z.object({
  notes: z.string().max(1000),
});

export const saleIdParamSchema = z.object({
  id: objectId,
});

export const getSalesQuerySchema = z.object({
  search: z.string().optional(),
  paymentStatus: z.enum(SALE_PAYMENT_STATUSES).optional(),
  paymentMethod: z.enum(SALE_PAYMENT_METHODS).optional(),
  status: z.enum(['completed', 'cancelled']).optional(),
  customer: objectId.optional(),
  store: objectId.optional(), // admin only — ignored/overridden for store_owner
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});