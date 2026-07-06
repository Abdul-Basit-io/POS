import { z } from "zod";
// Mirrors backend customer.validation.js's phone rule exactly (requires a
// country code, e.g. +1234567890) so bad input is caught client-side instead
// of round-tripping to the server. Install if not already a dependency:
//   npm install libphonenumber-js
import { isValidPhoneNumber } from "libphonenumber-js";

const phoneSchema = z
  .string({ required_error: "Phone number is required." })
  .trim()
  .min(7, "Phone number must be at least 7 characters.")
  .max(20, "Phone number cannot exceed 20 characters.")
  .refine((val) => {
    try {
      return isValidPhoneNumber(val);
    } catch {
      return false;
    }
  }, "Invalid phone number format. Please include country code (e.g., +1234567890).");

const nameSchema = z
  .string({ required_error: "Customer name is required." })
  .trim()
  .min(1, "Customer name cannot be empty.")
  .max(150, "Customer name cannot exceed 150 characters.");

// Optional email — empty string/undefined is fine, but anything provided
// must be a valid address.
const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .refine((val) => !val || z.string().email().safeParse(val).success, {
    message: "Invalid email address.",
  });

// POST /customer — status is deliberately not part of this schema. New
// customers are always created "active" server-side; status changes go
// through CustomerStatusToggle (PATCH), same split as Product's status.
export const createCustomerSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  address: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
});

// Admin has to pick a store when creating a customer (mirrors
// resolveStoreScope() in the controller — store_owner is scoped
// automatically, admin must supply it). Built as a function so the
// requirement only applies when the current user is an admin.
export const buildCreateCustomerSchema = (isAdmin) =>
  isAdmin
    ? createCustomerSchema.extend({
        store: z.string({ required_error: "Store is required." }).min(1, "Store is required."),
      })
    : createCustomerSchema;

// PATCH /customer/:id — store is not editable after creation, so it's
// intentionally omitted here too.
export const updateCustomerSchema = z
  .object({
    name: nameSchema.optional(),
    phone: phoneSchema.optional(),
    email: emailSchema,
    address: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });