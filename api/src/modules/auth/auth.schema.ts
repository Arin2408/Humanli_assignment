import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
// bcrypt only uses the first 72 bytes, so longer passwords are rejected instead of truncated.
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long');

// Strict: a request that tries to set "role" is rejected.
export const registerSchema = z.strictObject({ name: z.string().trim().min(2).max(80), email, password });
export const loginSchema = z.strictObject({ email, password: z.string().min(1).max(200) });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
