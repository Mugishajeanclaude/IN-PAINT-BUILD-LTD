const { z } = require('zod');

const { registerSchema } = require('./auth');

const roleEnum = z.enum(['admin', 'technician', 'customer']);
const statusEnum = z.enum(['active', 'inactive']);
const contactString = (max) => z.string().trim().max(max);

const createUserSchema = registerSchema.extend({
  role: roleEnum.default('customer'),
  status: statusEnum.default('active'),
});

const updateUserSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    email: z.string().trim().email('Enter a valid email').max(160).toLowerCase().optional(),
    phone: contactString(30).optional(),
    role: roleEnum.optional(),
    status: statusEnum.optional(),
    password: registerSchema.shape.password.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'No changes provided',
  });

const settingsSchema = z
  .object({
    companyName: z.string().trim().min(2).max(120).optional(),
    tagline: z.string().trim().max(160).optional(),
    phone: contactString(40).optional(),
    email: z.union([z.string().trim().email('Enter a valid email').max(160), z.literal('')]).optional(),
    address: contactString(300).optional(),
    aboutText: contactString(2000).optional(),
    acceptedPaymentMethods: z
      .array(z.enum(['mobile money', 'bank transfer', 'card']))
      .max(3)
      .optional(),
    mobileMoneyProvider: contactString(40).optional(),
    mobileMoneyNumber: contactString(30).optional(),
    bankName: contactString(80).optional(),
    bankAccountName: contactString(80).optional(),
    bankAccountNumber: contactString(40).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'No changes provided',
  });

module.exports = { createUserSchema, updateUserSchema, settingsSchema };
