import { z } from 'zod';
import {
  CLAIM_STATUSES,
  DIETARY_TAGS,
  FOOD_CATEGORIES,
  LISTING_STATUSES,
  QUANTITY_UNITS,
  USER_ROLES,
} from '../config/constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const objectIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid resource ID format'),
});

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must be a valid http(s) URL' }
  )
  .optional()
  .default('');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password cannot exceed 72 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
  role: z.enum(USER_ROLES).optional().default('both'),
  organization: z.string().trim().max(100).optional().default(''),
  phone: z.string().trim().max(24).optional().default(''),
  neighborhood: z.string().trim().max(80).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    role: z.enum(USER_ROLES).optional(),
    organization: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(24).optional(),
    neighborhood: z.string().trim().max(80).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be provided',
  });

const dateStringSchema = z
  .string()
  .datetime({ offset: true, message: 'Must be a valid ISO date-time string' })
  .or(z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Must be a valid date-time'));

export const createListingSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),
    category: z.enum(FOOD_CATEGORIES),
    dietaryTags: z.array(z.enum(DIETARY_TAGS)).max(6).optional().default([]),
    quantity: z.coerce.number().min(0.5, 'Quantity must be at least 0.5').max(1000),
    unit: z.enum(QUANTITY_UNITS).optional().default('servings'),
    totalServings: z.coerce.number().int('Servings must be a whole number').min(1).max(500),
    estimatedWeightKg: z.coerce.number().min(0.1).max(1000).optional(),
    pickupAddress: z.string().trim().min(5, 'Please provide a pickup address').max(200),
    neighborhood: z.string().trim().min(2, 'Please provide a neighborhood').max(80),
    pickupInstructions: z.string().trim().max(300).optional().default(''),
    pickupWindowStart: dateStringSchema,
    pickupWindowEnd: dateStringSchema,
    expiresAt: dateStringSchema,
    imageUrl: safeUrlSchema,
  })
  .superRefine((data, ctx) => {
    const start = new Date(data.pickupWindowStart);
    const end = new Date(data.pickupWindowEnd);
    const expires = new Date(data.expiresAt);
    const now = new Date();

    if (end <= start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pickupWindowEnd'],
        message: 'Pickup window end must be after start time',
      });
    }
    if (expires <= now) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiry time must be in the future',
      });
    }
    if (expires < end) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiry time cannot be earlier than the pickup window end',
      });
    }
  });

export const updateListingSchema = z
  .object({
    title: z.string().trim().min(3).max(100).optional(),
    description: z.string().trim().min(10).max(1000).optional(),
    category: z.enum(FOOD_CATEGORIES).optional(),
    dietaryTags: z.array(z.enum(DIETARY_TAGS)).max(6).optional(),
    quantity: z.coerce.number().min(0.5).max(1000).optional(),
    unit: z.enum(QUANTITY_UNITS).optional(),
    totalServings: z.coerce.number().int().min(1).max(500).optional(),
    estimatedWeightKg: z.coerce.number().min(0.1).max(1000).optional(),
    pickupAddress: z.string().trim().min(5).max(200).optional(),
    neighborhood: z.string().trim().min(2).max(80).optional(),
    pickupInstructions: z.string().trim().max(300).optional(),
    pickupWindowStart: dateStringSchema.optional(),
    pickupWindowEnd: dateStringSchema.optional(),
    expiresAt: dateStringSchema.optional(),
    imageUrl: safeUrlSchema,
    status: z.enum(['available', 'expired']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listListingsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(FOOD_CATEGORIES).optional(),
  dietary: z.enum(DIETARY_TAGS).optional(),
  neighborhood: z.string().trim().max(80).optional(),
  status: z.enum([...LISTING_STATUSES, 'all']).optional().default('available'),
  expiringSoon: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  mine: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  sort: z
    .enum(['newest', 'expiring_soon', 'most_servings'])
    .optional()
    .default('expiring_soon'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const createClaimSchema = z.object({
  listingId: z.string().regex(objectIdRegex, 'Invalid listing ID format'),
  servingsClaimed: z.coerce
    .number()
    .int('Servings must be a whole number')
    .min(1, 'Must claim at least 1 serving')
    .max(500),
  pickupNote: z.string().trim().max(300).optional().default(''),
  pickupEta: dateStringSchema.optional().nullable(),
});

export const updateClaimStatusSchema = z.object({
  status: z.enum(CLAIM_STATUSES).refine((s) => s !== 'pending', {
    message: 'Cannot transition a claim back to pending',
  }),
  note: z.string().trim().max(200).optional().default(''),
  pickupCode: z.string().trim().max(12).optional(),
});
