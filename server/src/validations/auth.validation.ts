import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Full name must be at least 2 characters long' })
    .max(100, { message: 'Full name cannot exceed 100 characters' }),
  email: z.string().trim().email({ message: 'Invalid email address format' }).toLowerCase(),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters long' })
    .max(100, { message: 'Password cannot exceed 100 characters' })
    .regex(/[a-zA-Z]/, { message: 'Password must contain at least one letter' })
    .regex(/[0-9]/, { message: 'Password must contain at least one number' }),
  role: z.enum(['SEEKER', 'OWNER'], {
    errorMap: () => ({ message: "Role must be either 'SEEKER' or 'OWNER'" }),
  }),
  phone: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email({ message: 'Invalid email address format' }).toLowerCase(),
  password: z.string().min(1, { message: 'Password is required' }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
