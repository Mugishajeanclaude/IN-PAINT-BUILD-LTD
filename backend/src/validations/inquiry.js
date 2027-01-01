const { z } = require('zod');

const inquiryServices = [
  'House Painting',
  'Building Construction',
  'Interior & Exterior Finishing',
  'Renovation',
  'General Construction Services',
  'Other',
];

const createInquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email').max(160).toLowerCase(),
  phone: z.string().trim().max(30).optional().default(''),
  service: z.enum(inquiryServices, { message: 'Select a service type' }),
  message: z
    .string()
    .trim()
    .min(10, 'Please describe your project (at least 10 characters)')
    .max(2000),
});

const updateInquirySchema = z.object({
  status: z.enum(['new', 'read', 'closed']),
});

module.exports = { createInquirySchema, updateInquirySchema, inquiryServices };
