import { z } from 'zod';

export const createBookingSchema = z
  .object({
    listingId: z.string().trim().min(1, { message: 'Listing ID is required' }),
    bookingType: z.enum(['SALE_TOKEN', 'RENT_RESERVATION'], {
      message: 'Booking type must be either SALE_TOKEN or RENT_RESERVATION',
    }),
    amount: z
      .number({ invalid_type_error: 'Amount must be a valid number' })
      .positive({ message: 'Amount must be greater than zero' })
      .optional(),
    moveInDate: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => {
          if (!val) return true;
          const parsed = new Date(val);
          return !isNaN(parsed.getTime());
        },
        { message: 'Invalid move-in date format' }
      ),
    leaseMonths: z
      .number({ invalid_type_error: 'Lease duration must be an integer' })
      .int()
      .optional()
      .refine((val) => val === undefined || [3, 6, 11, 12].includes(val), {
        message: 'Lease duration must be 3, 6, 11, or 12 months',
      }),
  })
  .superRefine((data, ctx) => {
    if (data.bookingType === 'RENT_RESERVATION') {
      if (!data.moveInDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['moveInDate'],
          message: 'Move-in date is required for rental reservations',
        });
      } else {
        const moveIn = new Date(data.moveInDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (moveIn < today) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['moveInDate'],
            message: 'Move-in date cannot be in the past',
          });
        }
      }

      if (data.leaseMonths === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['leaseMonths'],
          message: 'Lease duration (3, 6, 11, or 12 months) is required for rental reservations',
        });
      }
    }
  });

export const cancelBookingSchema = z.object({
  reason: z
    .string({ required_error: 'Cancellation reason is required' })
    .trim()
    .min(3, { message: 'Cancellation reason must be at least 3 characters' })
    .max(500, { message: 'Cancellation reason cannot exceed 500 characters' }),
});

export const rejectBookingSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(500, { message: 'Rejection reason cannot exceed 500 characters' })
    .optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type RejectBookingInput = z.infer<typeof rejectBookingSchema>;
