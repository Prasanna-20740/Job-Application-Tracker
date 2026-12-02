import { z } from 'zod';

export const applicationSchema = z.object({
  company: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(100, 'Company name cannot exceed 100 characters'),

  role: z
    .string()
    .trim()
    .min(2, 'Job role must be at least 2 characters')
    .max(100, 'Job role cannot exceed 100 characters'),

  status: z.enum(
  ['APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED'],
  { error: 'Please select a valid application status' }
),

  
date: z
  .string()
  .min(1, 'Application date is required')
  .refine((value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);

    return (
      parsedDate.getFullYear() === year &&
      parsedDate.getMonth() === month - 1 &&
      parsedDate.getDate() === day
    );
  }, 'Please enter a valid date'),


  notes: z
    .string()
    .trim()
    .max(1000, 'Notes cannot exceed 1000 characters'),
});