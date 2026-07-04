import { z } from 'zod';
import { REPORTS_DATE_FILTERS } from '../services/reports.service.js';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid ObjectId');

// Shared by every report — date filter + pagination + sort + export are
// common to all endpoints per the spec, so a single base schema is
// extended per-report only where a report supports `search`.
const baseReportQuerySchema = z.object({
  filter: z.enum(REPORTS_DATE_FILTERS).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  export: z.enum(['csv', 'excel']).optional(),
  // Admin only — ignored for store_owner, who is always scoped to their own store.
  store: objectId.optional(),
});

const withSearch = baseReportQuerySchema.extend({
  search: z.string().optional(),
});

export const salesReportQuerySchema = withSearch;
export const productSalesReportQuerySchema = withSearch;
export const categorySalesReportQuerySchema = withSearch;
export const customerReportQuerySchema = withSearch;
export const inventoryReportQuerySchema = withSearch;
export const lowStockReportQuerySchema = withSearch;
export const dailySalesReportQuerySchema = baseReportQuerySchema;
export const monthlySalesReportQuerySchema = baseReportQuerySchema;
export const yearlySalesReportQuerySchema = baseReportQuerySchema;
export const paymentReportQuerySchema = baseReportQuerySchema;
export const topProductsReportQuerySchema = baseReportQuerySchema;
export const topCustomersReportQuerySchema = baseReportQuerySchema;
export const storeReportQuerySchema = withSearch;