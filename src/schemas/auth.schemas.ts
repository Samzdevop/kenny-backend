import { z } from 'zod';
import { validatePhoneNumber } from '../utils/phoneFormat';

/* ---- shared primitives ---- */
const genderEnum = z.enum(['MALE', 'FEMALE']);
const maritalEnum = z.enum([
  'SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED',
]);
const bloodEnum = z.enum([
  'A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE',
  'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE',
]);
const facilityEnum = z.enum([
  'HOSPITAL', 'CLINIC', 'DIAGNOSTIC_CENTER',
  'PHARMACY', 'SPECIALIST_CENTER', 'OTHER',
]);

const phoneField = z.string()
  .min(10, 'Phone must be at least 10 digits')
  .refine(validatePhoneNumber, {
    message: 'Phone must be valid international or local Nigerian format',
  });

const baseUserFields = {
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Full name is required'),
  phone: phoneField.optional(),
};

/* ---- patient body ---- */
const patientBody = z.object({
  ...baseUserFields,
  role: z.literal('USER'),
  dateOfBirth: z.string().refine(
    (v) => !isNaN(new Date(v).getTime()),
    'Invalid date of birth',
  ),
  gender: genderEnum,
  address: z.string().min(3, 'Address is required'),
  maritalStatus: maritalEnum,
  bloodGroup: bloodEnum.optional(),
  allergies: z.array(z.string()).default([]),
  healthConditions: z.array(z.string()).default([]),
  recentMedicalTests: z.array(z.string()).default([]),
  medications: z.array(z.string()).default([]),
  weight: z.number().positive().optional(),
  height: z.number().positive().optional(),
});

/* ---- medical personnel body ---- */
const medicalPersonnelBody = z.object({
  ...baseUserFields,
  role: z.literal('MEDICAL_PERSONNEL'),
  hospitalName: z.string().min(2, 'Hospital name is required'),
  dateOfIncorporation: z.string().refine(
    (v) => !isNaN(new Date(v).getTime()),
    'Invalid date of incorporation',
  ),
  facilityType: facilityEnum,
  hospitalAddress: z.string().min(3, 'Hospital address is required'),
  branches: z.array(z.string()).default([]),
  workHours: z.record(z.string(), z.string()).optional(),
  licenseNumber: z.string().optional(),
});

/* ---- discriminated union used by POST /reg ---- */
export const registerSchema = z.object({
  body: z.discriminatedUnion('role', [patientBody, medicalPersonnelBody]),
});

/* ---- admin register ---- */
export const adminRegisterSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    fullName: z.string().min(2),
    phone: phoneField.optional(),
    location: z.string().optional(),
  }),
});

/* ---- staff register (admin-only) ---- */
export const staffRegisterSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    fullName: z.string().min(2),
    phone: phoneField.optional(),
    location: z.string().optional(),
    employeeId: z.string().min(1),
    department: z.string().min(1),
  }),
});

/* ---- login ---- */
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

/* ---- verify ---- */
export const verifyAccountSchema = z.object({
  body: z.object({
    email: z.string().email(),
    verificationCode: z.string().length(4, 'Verification code must be 4 digits'),
  }),
});

export const requestVerificationSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

/* ---- password reset ---- */
export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().email(),
    token: z.string().min(1),
    password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});