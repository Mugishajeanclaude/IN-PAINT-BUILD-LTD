const { z } = require('zod');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email').max(160).toLowerCase(),
  password: passwordSchema,
  phone: z.string().trim().max(30).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    avatar: z.string().trim().max(300).optional(),
    currentPassword: z.string().optional(),
    password: passwordSchema.optional(),
  })
  .refine((data) => !data.password || Boolean(data.currentPassword), {
    message: 'Current password is required to change your password',
    path: ['currentPassword'],
  });

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email').max(160).toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Password reset link is invalid or expired').max(200),
  password: passwordSchema,
});

const googleAuthSchema = z.object({
  credential: z.string().trim().min(1, 'Google credential is required'),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
};
