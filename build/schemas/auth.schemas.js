"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.requestVerificationSchema = exports.verifyAccountSchema = exports.loginSchema = exports.staffRegisterSchema = exports.adminRegisterSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
const phoneFormat_1 = require("../utils/phoneFormat");
/* ---- shared primitives ---- */
const genderEnum = zod_1.z.enum(['MALE', 'FEMALE']);
const maritalEnum = zod_1.z.enum([
    'SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED',
]);
const bloodEnum = zod_1.z.enum([
    'A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE',
    'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE',
]);
const facilityEnum = zod_1.z.enum([
    'HOSPITAL', 'CLINIC', 'DIAGNOSTIC_CENTER',
    'PHARMACY', 'SPECIALIST_CENTER', 'OTHER',
]);
const phoneField = zod_1.z.string()
    .min(10, 'Phone must be at least 10 digits')
    .refine(phoneFormat_1.validatePhoneNumber, {
    message: 'Phone must be valid international or local Nigerian format',
});
const baseUserFields = {
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters'),
    fullName: zod_1.z.string().min(2, 'Full name is required'),
    phone: phoneField.optional(),
};
/* ---- patient body ---- */
const patientBody = zod_1.z.object({
    ...baseUserFields,
    role: zod_1.z.literal('USER'),
    dateOfBirth: zod_1.z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid date of birth'),
    gender: genderEnum,
    address: zod_1.z.string().min(3, 'Address is required'),
    maritalStatus: maritalEnum,
    bloodGroup: bloodEnum.optional(),
    allergies: zod_1.z.array(zod_1.z.string()).default([]),
    healthConditions: zod_1.z.array(zod_1.z.string()).default([]),
    recentMedicalTests: zod_1.z.array(zod_1.z.string()).default([]),
    medications: zod_1.z.array(zod_1.z.string()).default([]),
    weight: zod_1.z.number().positive().optional(),
    height: zod_1.z.number().positive().optional(),
});
/* ---- medical personnel body ---- */
const medicalPersonnelBody = zod_1.z.object({
    ...baseUserFields,
    role: zod_1.z.literal('MEDICAL_PERSONNEL'),
    hospitalName: zod_1.z.string().min(2, 'Hospital name is required'),
    dateOfIncorporation: zod_1.z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid date of incorporation'),
    facilityType: facilityEnum,
    hospitalAddress: zod_1.z.string().min(3, 'Hospital address is required'),
    branches: zod_1.z.array(zod_1.z.string()).default([]),
    workHours: zod_1.z.record(zod_1.z.string()).optional(),
    licenseNumber: zod_1.z.string().optional(),
});
/* ---- discriminated union used by POST /reg ---- */
exports.registerSchema = zod_1.z.object({
    body: zod_1.z.discriminatedUnion('role', [patientBody, medicalPersonnelBody]),
});
/* ---- admin register ---- */
exports.adminRegisterSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(8),
        fullName: zod_1.z.string().min(2),
        phone: phoneField.optional(),
        location: zod_1.z.string().optional(),
    }),
});
/* ---- staff register (admin-only) ---- */
exports.staffRegisterSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(8),
        fullName: zod_1.z.string().min(2),
        phone: phoneField.optional(),
        location: zod_1.z.string().optional(),
        employeeId: zod_1.z.string().min(1),
        department: zod_1.z.string().min(1),
    }),
});
/* ---- login ---- */
exports.loginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('Invalid email address'),
        password: zod_1.z.string().min(1, 'Password is required'),
    }),
});
/* ---- verify ---- */
exports.verifyAccountSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        verificationCode: zod_1.z.string().length(4, 'Verification code must be 4 digits'),
    }),
});
exports.requestVerificationSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
    }),
});
/* ---- password reset ---- */
exports.forgotPasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
    }),
});
exports.resetPasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        token: zod_1.z.string().min(1),
        password: zod_1.z.string().min(8, 'Password must be at least 8 characters'),
    }),
});
