import { z } from 'zod';

export const createPatientProfileSchema = z.object({
  body: z.object({
    dateOfBirth: z.string(),
    gender: z.enum(['MALE', 'FEMALE']),
    address: z.string().min(3),
    maritalStatus: z.enum(['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED']),
    bloodGroup: z.enum([
      'A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE',
      'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE',
    ]).optional(),
    allergies: z.array(z.string()).default([]),
    healthConditions: z.array(z.string()).default([]),
    recentMedicalTests: z.array(z.string()).default([]),
    medications: z.array(z.string()).default([]),
    weight: z.number().positive().optional(),
    height: z.number().positive().optional(),
  }),
});

export const updatePatientProfileSchema = createPatientProfileSchema.partial().omit({});

export const medicalRecordSchema = z.object({
  body: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    recordType: z.enum(['diagnosis', 'lab_result', 'prescription', 'surgery', 'other']),
    recordDate: z.string(),
    doctorName: z.string().optional(),
    hospitalId: z.string().optional(),
  }),
});

export const vitalRecordSchema = z.object({
  body: z.object({
    bloodPressure: z.string().regex(/^\d{2,3}\/\d{2,3}$/).optional(),
    heartRate: z.number().int().positive().optional(),
    temperature: z.number().optional(),
    respiratoryRate: z.number().int().positive().optional(),
    oxygenSaturation: z.number().int().min(0).max(100).optional(),
    weight: z.number().positive().optional(),
    height: z.number().positive().optional(),
    bloodSugar: z.number().positive().optional(),
    notes: z.string().optional(),
    recordedAt: z.string().optional(),
  }),
});

export const hospitalVisitSchema = z.object({
  body: z.object({
    hospitalId: z.string().optional(),          
    hospital: z.object({                         
      name: z.string().min(1),
      address: z.string().min(1),
      phone: z.string().optional(),
      email: z.string().email().optional(),
      website: z.string().url().optional(),
      facilityType: z.enum(['HOSPITAL','CLINIC','DIAGNOSTIC_CENTER','PHARMACY','SPECIALIST_CENTER','OTHER']).optional(),
    }).optional(),
    visitDate: z.string(),
    reason: z.string().optional(),
    doctorName: z.string().optional(),
    notes: z.string().optional(),
  }).refine(d => d.hospitalId || d.hospital, {
    message: 'Either hospitalId or hospital object is required',
  }),
});