import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const createAccountSchema = z.object({
  // Customer fields
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Enter a valid PAN (e.g. ABCDE1234F)'),
  aadhaarLast4: z.string().regex(/^\d{4}$/, 'Enter last 4 digits of Aadhaar'),
  // Account fields
  accountType: z.enum(['savings', 'current'], { required_error: 'Select an account type' }),
  initialDeposit: z.string().refine(
    (val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0,
    'Enter a valid deposit amount'
  ),
})

export const sendMoneySchema = z.object({
  fromAccountId: z.string().min(1, 'Select a source account'),
  destinationBankId: z.string().min(1, 'Select a destination bank'),
  toAccountNumber: z.string().min(8, 'Enter a valid account number'),
  amount: z.string().refine(
    (val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0,
    'Enter a valid amount greater than 0'
  ),
  mode: z.enum(['internal', 'imps', 'neft'], { required_error: 'Select a transfer mode' }),
  remarks: z.string().max(100).optional(),
})

export const createStaffSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  role: z.enum(['teller', 'manager', 'admin'], { required_error: 'Select a role' }),
})
