import { z } from 'zod';
import { DASHBOARD_DATE_FILTERS } from '../services/dashboard.service.js';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid ObjectId');

export const getDashboardQuerySchema = z
  .object({
    filter: z.enum(DASHBOARD_DATE_FILTERS).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    // Admin only — ignored for store_owner, who is always scoped to their own store.
    store: objectId.optional(),
  })
  .refine((data) => (data.startDate && !data.endDate ? false : true), {
    message: 'endDate is required when startDate is provided.',
    path: ['endDate'],
  })
  .refine((data) => (data.endDate && !data.startDate ? false : true), {
    message: 'startDate is required when endDate is provided.',
    path: ['startDate'],
  });