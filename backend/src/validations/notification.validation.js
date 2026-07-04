import { z } from 'zod';
import mongoose from 'mongoose';

// Query params for GET /notifications. Parsed manually inside the controller
// (rather than via the `validate` middleware, which this project wires up
// for req.body) since query values arrive as strings and need coercion.
export const getNotificationsQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => Math.max(parseInt(val, 10), 1) || 1),
  limit: z
    .string()
    .optional()
    .transform((val) => Math.max(parseInt(val, 10), 1) || 10),
  search: z.string().trim().optional(),
});

export const notificationIdParamSchema = z.object({
  id: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid notification id.',
  }),
});