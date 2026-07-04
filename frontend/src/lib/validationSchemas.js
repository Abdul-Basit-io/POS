/**
 * Zod validation schemas for forms.
 * 
 * Mirrors backend validation rules to keep client/server validation in sync.
 * Used with react-hook-form's zodResolver.
 */

import { z } from 'zod'

/**
 * Login schema - email + password
 */
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
})

/**
 * Set password schema - matches backend requirements exactly
 * Backend rules: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number
 */
export const setPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, 'Password is required')
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

/**
 * Password requirements for visual checklist
 * Used by SetPassword component to show real-time validation feedback
 */
export const passwordRequirements = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (password) => password.length >= 8,
  },
  {
    id: 'uppercase',
    label: 'One uppercase letter',
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: 'lowercase',
    label: 'One lowercase letter',
    test: (password) => /[a-z]/.test(password),
  },
  {
    id: 'number',
    label: 'One number',
    test: (password) => /[0-9]/.test(password),
  },
]

/**
 * Create store schema - matches backend validation exactly
 * Backend rules from store.validation.js
 */
export const createStoreSchema = z.object({
  storeName: z
    .string()
    .min(1, 'Store name is required')
    .min(2, 'Store name must be at least 2 characters')
    .max(100, 'Store name cannot exceed 100 characters')
    .trim(),
  ownerName: z
    .string()
    .min(1, 'Owner name is required')
    .min(2, 'Owner name must be at least 2 characters')
    .max(100, 'Owner name cannot exceed 100 characters')
    .trim(),
  ownerEmail: z
    .string()
    .min(1, 'Owner email is required')
    .email('Invalid email format')
    .toLowerCase()
    .trim(),
  address: z.string().optional().or(z.literal('')),
  phone: z
    .string()
    .regex(/^[\+\d\s\-]{7,15}$/, 'Invalid phone number format (7-15 characters, +, digits, spaces, dashes allowed)')
    .optional()
    .or(z.literal('')),
})
