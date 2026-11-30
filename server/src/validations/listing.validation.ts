import { z } from 'zod';
import { PropertyType, ListingType, ContactRole } from '@prisma/client';

export const listingFilterSchema = z
  .object({
    q: z
      .string()
      .trim()
      .max(100, { message: 'Search query cannot exceed 100 characters' })
      .optional(),
    city: z
      .string()
      .trim()
      .max(100, { message: 'City name cannot exceed 100 characters' })
      .optional(),
    state: z
      .string()
      .trim()
      .max(100, { message: 'State name cannot exceed 100 characters' })
      .optional(),
    zoom: z.coerce.number().min(0).max(22).optional(),
    showBooked: z.preprocess((val) => {
      if (typeof val === 'string') return val === 'true' || val === '1';
      return val;
    }, z.boolean().optional()),
    availabilityStatus: z.enum(['AVAILABLE', 'BOOKED', 'SOLD_OR_RENTED']).optional(),
    minPrice: z.coerce.number().min(0, { message: 'Minimum price cannot be negative' }).optional(),
    maxPrice: z.coerce.number().min(0, { message: 'Maximum price cannot be negative' }).optional(),
    propertyType: z
      .union([
        z.nativeEnum(PropertyType),
        z.string().transform((val) =>
          val
            .split(',')
            .map((item) => item.trim() as PropertyType)
            .filter((item) => Object.values(PropertyType).includes(item))
        ),
        z.array(z.nativeEnum(PropertyType)),
      ])
      .optional(),
    listingType: z.nativeEnum(ListingType).optional(),
    bedrooms: z
      .union([
        z.literal('4+'),
        z.coerce.number().int().min(0, { message: 'Bedrooms must be greater than or equal to 0' }),
      ])
      .optional(),
    minArea: z.coerce.number().min(0, { message: 'Minimum area cannot be negative' }).optional(),
    maxArea: z.coerce.number().min(0, { message: 'Maximum area cannot be negative' }).optional(),
    amenities: z
      .union([
        z.string().transform((val) =>
          val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        ),
        z.array(z.string().trim().min(1)),
      ])
      .optional(),
    bbox: z
      .string()
      .trim()
      .transform((val, ctx) => {
        const parts = val.split(',').map((p) => parseFloat(p.trim()));
        if (parts.length !== 4 || parts.some((p) => isNaN(p))) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Bounding box must contain exactly 4 numeric values: minLat,minLng,maxLat,maxLng',
          });
          return z.NEVER;
        }

        const minLat = parts[0];
        const minLng = parts[1];
        const maxLat = parts[2];
        const maxLng = parts[3];

        if (
          minLat === undefined ||
          minLng === undefined ||
          maxLat === undefined ||
          maxLng === undefined
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              'Bounding box must contain exactly 4 numeric values: minLat,minLng,maxLat,maxLng',
          });
          return z.NEVER;
        }
        if (minLat < -90 || minLat > 90 || maxLat < -90 || maxLat > 90) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Latitude values must be between -90 and 90 degrees',
          });
          return z.NEVER;
        }

        if (minLng < -180 || minLng > 180 || maxLng < -180 || maxLng > 180) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Longitude values must be between -180 and 180 degrees',
          });
          return z.NEVER;
        }

        if (minLat > maxLat || minLng > maxLng) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Invalid bounding box: minLat must be <= maxLat and minLng must be <= maxLng',
          });
          return z.NEVER;
        }

        return [minLat, minLng, maxLat, maxLng] as [number, number, number, number];
      })
      .optional(),
    sort: z
      .enum(['newest', 'price_asc', 'price_desc', 'area'], {
        errorMap: () => ({
          message: "Sort option must be 'newest', 'price_asc', 'price_desc', or 'area'",
        }),
      })
      .default('newest'),
    page: z.coerce.number().int().min(1, { message: 'Page must be a positive integer' }).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1, { message: 'Page size must be at least 1' })
      .max(50, { message: 'Page size cannot exceed 50' })
      .default(20),
  })
  .refine(
    (data) => {
      if (data.minPrice !== undefined && data.maxPrice !== undefined) {
        return data.minPrice <= data.maxPrice;
      }
      return true;
    },
    {
      message: 'Minimum price cannot be greater than maximum price',
      path: ['minPrice'],
    }
  )
  .refine(
    (data) => {
      if (data.minArea !== undefined && data.maxArea !== undefined) {
        return data.minArea <= data.maxArea;
      }
      return true;
    },
    {
      message: 'Minimum area cannot be greater than maximum area',
      path: ['minArea'],
    }
  );

export const createListingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, { message: 'Title must be at least 5 characters long' })
    .max(150, { message: 'Title cannot exceed 150 characters' }),
  propertyType: z.nativeEnum(PropertyType, {
    errorMap: () => ({ message: 'Invalid property type' }),
  }),
  listingType: z.nativeEnum(ListingType, {
    errorMap: () => ({ message: 'Invalid listing type (must be SALE or RENT)' }),
  }),
  price: z.coerce.number().positive({ message: 'Price must be a positive number' }),
  bookingAmount: z.coerce
    .number()
    .positive({ message: 'Booking token amount must be positive' })
    .optional(),
  bedrooms: z.coerce.number().int().min(0, { message: 'Bedrooms must be 0 or more' }).default(0),
  bathrooms: z.coerce
    .number()
    .int()
    .min(0, { message: 'Bathrooms must be 0 or more' })
    .nullable()
    .optional(),
  builtUpAreaSqft: z.coerce
    .number()
    .positive({ message: 'Built-up area must be greater than 0 sq.ft' }),
  description: z
    .string()
    .trim()
    .min(20, { message: 'Description must be at least 20 characters long' })
    .max(5000, { message: 'Description cannot exceed 5000 characters' }),
  address: z.string().trim().min(5, { message: 'Address must be at least 5 characters' }).max(255),
  locality: z
    .string()
    .trim()
    .min(2, { message: 'Locality must be at least 2 characters' })
    .max(100),
  city: z.string().trim().min(2, { message: 'City must be at least 2 characters' }).max(100),
  state: z.string().trim().min(2, { message: 'State must be at least 2 characters' }).max(100),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, { message: 'PIN code must be a valid 6-digit Indian postal code' }),
  latitude: z.coerce
    .number()
    .min(6.0, { message: 'Latitude must be within India (6.0° N to 38.0° N)' })
    .max(38.0, { message: 'Latitude must be within India (6.0° N to 38.0° N)' }),
  longitude: z.coerce
    .number()
    .min(68.0, { message: 'Longitude must be within India (68.0° E to 98.0° E)' })
    .max(98.0, { message: 'Longitude must be within India (68.0° E to 98.0° E)' }),
  contactName: z
    .string()
    .trim()
    .min(2, { message: 'Contact name must be at least 2 characters' })
    .max(100),
  contactPhone: z
    .string()
    .trim()
    .min(7, { message: 'Phone number must be at least 7 digits' })
    .max(20),
  contactEmail: z
    .string()
    .trim()
    .email({ message: 'Valid contact email address is required' })
    .toLowerCase(),
  contactRole: z.nativeEnum(ContactRole).default(ContactRole.OWNER),
  amenityIds: z.array(z.string()).optional(),
});

export const updateListingSchema = createListingSchema.partial();

export const locationSuggestSchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, { message: 'Query must be at least 2 characters long' })
    .max(50, { message: 'Query cannot exceed 50 characters' }),
});

export type ListingFilterInput = z.infer<typeof listingFilterSchema>;
export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
