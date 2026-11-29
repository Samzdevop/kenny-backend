import { NextFunction, Request, Response } from 'express';
import prisma from '../prisma';
import { sendSuccessResponse } from '../utils/sendSuccessResponse';
import { NotFoundError } from '../errors/NotFoundError';
import { ForbiddenError } from '../errors/ForbiddenError';
import { BadRequestError } from '../errors/BadRequestError';
import { uploadToAzure, deleteFile, STORAGE_CONTAINERS } from '../config/upload';
import { generateAccessCode, generateUniquePatientCredentials } from '../utils/patientIds.util';

const getUserId = (req: Request): string => (req.user as any)?.id;


export const getPatientProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const profile = await prisma.patientProfile.findUnique({
      where: { userId },
      include: { user: { select: { id: true, email: true, fullName: true, avatar: true, phone: true } } },
    });
    if (!profile) throw new NotFoundError('Patient profile not found. Please complete onboarding.');
    sendSuccessResponse(res, 'Profile retrieved', profile);
  } catch (e) { next(e); }
};

export const upsertPatientProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const existing = await prisma.patientProfile.findUnique({ where: { userId } });

    const data = {
      dateOfBirth: new Date(req.body.dateOfBirth),
      gender: req.body.gender,
      address: req.body.address,
      maritalStatus: req.body.maritalStatus,
      bloodGroup: req.body.bloodGroup ?? null,
      allergies: req.body.allergies ?? [],
      healthConditions: req.body.healthConditions ?? [],
      recentMedicalTests: req.body.recentMedicalTests ?? [],
      medications: req.body.medications ?? [],
      weight: req.body.weight ?? null,
      height: req.body.height ?? null,
    };

    let profile;
    if (existing) {
      profile = await prisma.patientProfile.update({ where: { userId }, data });
    } else {
      const { patientId, accessCode } = await generateUniquePatientCredentials();
      profile = await prisma.patientProfile.create({
        data: { userId, patientId, accessCode, ...data },
      });
    }

    // mark user profile complete
    await prisma.user.update({ where: { id: userId }, data: { isProfileComplete: true } });

    sendSuccessResponse(res, 'Profile saved', profile);
  } catch (e) { next(e); }
};

export const updateAvatar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    if (!req.file) throw new BadRequestError('No avatar file uploaded');

    let url: string;
    if (process.env.STORAGE_DRIVER === 'azure') {
      url = await uploadToAzure(req.file, STORAGE_CONTAINERS.USER_AVATARS);
    } else if (process.env.STORAGE_DRIVER === 's3') {
      const f: any = req.file;
      url = f.location || `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${f.key}`;
    } else {
      url = `/uploads/${req.file.filename}`;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatar: url },
      select: { id: true, avatar: true },
    });
    sendSuccessResponse(res, 'Avatar updated', user);
  } catch (e) { next(e); }
};

export const removeAvatar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { avatar: true } });
    if (!user) throw new NotFoundError('User not found');

    if (user.avatar) {
      const key = user.avatar.split('/').pop();
      if (key) await deleteFile(key, STORAGE_CONTAINERS.USER_AVATARS);
    }
    await prisma.user.update({ where: { id: userId }, data: { avatar: null } });
    sendSuccessResponse(res, 'Avatar removed');
  } catch (e) { next(e); }
};

/* ---------------- DOCUMENTS ---------------- */

export const uploadUserDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    if (!req.file) throw new BadRequestError('No document uploaded');

    let url: string;
    if (process.env.STORAGE_DRIVER === 'azure') {
      url = await uploadToAzure(req.file, STORAGE_CONTAINERS.USER_DOCUMENTS);
    } else if (process.env.STORAGE_DRIVER === 's3') {
      const f: any = req.file;
      url = f.location || `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${f.key}`;
    } else {
      url = `/uploads/${req.file.filename}`;
    }

    const doc = await prisma.userDocument.create({
      data: {
        patientId: userId,
        name: req.body.name || req.file.originalname,
        type: req.body.type || 'other',
        url,
        key: req.file.filename || (req.file as any).key || '',
        size: req.file.size,
        mimeType: req.file.mimetype,
        container: STORAGE_CONTAINERS.USER_DOCUMENTS,
        medicalRecordId: req.body.medicalRecordId || null,
      },
    });
    sendSuccessResponse(res, 'Document uploaded', doc, 201);
  } catch (e) { next(e); }
};

export const listUserDocuments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const docs = await prisma.userDocument.findMany({
      where: { patientId: userId },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccessResponse(res, 'Documents retrieved', docs);
  } catch (e) { next(e); }
};

export const deleteUserDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const doc = await prisma.userDocument.findFirst({
      where: { id: Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, patientId: userId },
    });
    if (!doc) throw new NotFoundError('Document not found');
    await deleteFile(doc.key, doc.container || STORAGE_CONTAINERS.USER_DOCUMENTS);
    await prisma.userDocument.delete({ where: { id: doc.id } });
    sendSuccessResponse(res, 'Document deleted');
  } catch (e) { next(e); }
};

/* ---------------- MEDICAL RECORDS ---------------- */

export const listMedicalRecords = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const records = await prisma.medicalRecord.findMany({
      where: { patientId: userId },
      include: { hospital: true, documents: true },
      orderBy: { recordDate: 'desc' },
    });
    sendSuccessResponse(res, 'Medical records retrieved', records);
  } catch (e) { next(e); }
};

export const addMedicalRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const record = await prisma.medicalRecord.create({
      data: {
        patientId: userId,
        title: req.body.title,
        description: req.body.description ?? null,
        recordType: req.body.recordType,
        recordDate: new Date(req.body.recordDate),
        doctorName: req.body.doctorName ?? null,
        hospitalId: req.body.hospitalId ?? null,
      },
      include: { hospital: true },
    });
    sendSuccessResponse(res, 'Medical record added', record, 201);
  } catch (e) { next(e); }
};

export const updateMedicalRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const recordId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const exists = await prisma.medicalRecord.findFirst({
      where: { id: recordId, patientId: userId },
    });
    if (!exists) throw new NotFoundError('Medical record not found');

    const record = await prisma.medicalRecord.update({
      where: { id: recordId },
      data: {
        ...(req.body.title && { title: req.body.title }),
        ...(req.body.description !== undefined && { description: req.body.description }),
        ...(req.body.recordType && { recordType: req.body.recordType }),
        ...(req.body.recordDate && { recordDate: new Date(req.body.recordDate) }),
        ...(req.body.doctorName !== undefined && { doctorName: req.body.doctorName }),
        ...(req.body.hospitalId !== undefined && { hospitalId: req.body.hospitalId }),
      },
      include: { hospital: true },
    });
    sendSuccessResponse(res, 'Medical record updated', record);
  } catch (e) { next(e); }
};

export const deleteMedicalRecord = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const recordId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const exists = await prisma.medicalRecord.findFirst({
      where: { id: recordId, patientId: userId },
    });
    if (!exists) throw new NotFoundError('Medical record not found');
    await prisma.medicalRecord.delete({ where: { id: recordId } });
    sendSuccessResponse(res, 'Medical record deleted');
  } catch (e) { next(e); }
};

/* ---------------- VITALS ---------------- */

export const listVitals = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const vitals = await prisma.vitalRecord.findMany({
      where: { patientId: userId },
      orderBy: { recordedAt: 'desc' },
    });
    sendSuccessResponse(res, 'Vital history retrieved', vitals);
  } catch (e) { next(e); }
};

export const addVital = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const vital = await prisma.vitalRecord.create({
      data: {
        patientId: userId,
        bloodPressure: req.body.bloodPressure ?? null,
        heartRate: req.body.heartRate ?? null,
        temperature: req.body.temperature ?? null,
        respiratoryRate: req.body.respiratoryRate ?? null,
        oxygenSaturation: req.body.oxygenSaturation ?? null,
        weight: req.body.weight ?? null,
        height: req.body.height ?? null,
        bloodSugar: req.body.bloodSugar ?? null,
        notes: req.body.notes ?? null,
        ...(req.body.recordedAt && { recordedAt: new Date(req.body.recordedAt) }),
      },
    });
    sendSuccessResponse(res, 'Vital record added', vital, 201);
  } catch (e) { next(e); }
};

export const updateVital = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const exists = await prisma.vitalRecord.findFirst({
      where: { id, patientId: userId },
    });
    if (!exists) throw new NotFoundError('Vital record not found');
    const vital = await prisma.vitalRecord.update({
      where: { id },
      data: req.body,
    });
    sendSuccessResponse(res, 'Vital record updated', vital);
  } catch (e) { next(e); }
};

export const deleteVital = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const exists = await prisma.vitalRecord.findFirst({
      where: { id, patientId: userId },
    });
    if (!exists) throw new NotFoundError('Vital record not found');
    await prisma.vitalRecord.delete({ where: { id } });
    sendSuccessResponse(res, 'Vital record deleted');
  } catch (e) { next(e); }
};

/* ---------------- HOSPITAL VISITS ---------------- */

export const listHospitalVisits = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const visits = await prisma.hospitalVisit.findMany({
      where: { patientId: userId },
      include: { hospital: true },
      orderBy: { visitDate: 'desc' },
    });
    sendSuccessResponse(res, 'Hospital visits retrieved', visits);
  } catch (e) { next(e); }
};

export const addHospitalVisit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);

    let hospitalId = req.body.hospitalId;
    if (!hospitalId) {
      const h = req.body.hospital;
      // Reuse existing hospital by name+address (nice-to-have)
      const existing = await prisma.hospital.findFirst({
        where: { name: h.name, address: h.address },
      });
      if (existing) {
        hospitalId = existing.id;
      } else {
        const created = await prisma.hospital.create({
          data: {
            name: h.name,
            address: h.address,
            phone: h.phone ?? null,
            email: h.email ?? null,
            website: h.website ?? null,
            facilityType: h.facilityType ?? null,
          },
        });
        hospitalId = created.id;
      }
    }

    const visit = await prisma.hospitalVisit.create({
      data: {
        patientId: userId,
        hospitalId,
        visitDate: new Date(req.body.visitDate),
        reason: req.body.reason ?? null,
        doctorName: req.body.doctorName ?? null,
        notes: req.body.notes ?? null,
      },
      include: { hospital: true },
    });
    sendSuccessResponse(res, 'Hospital visit added', visit, 201);
  } catch (e) { next(e); }
};


export const rotateAccessCode = async (req:Request, res:Response, next:NextFunction) => {
  try {
    const userId = getUserId(req);
    const code = generateAccessCode();
    const profile = await prisma.patientProfile.update({
      where: { userId }, data: { accessCode: code }, select: { accessCode: true },
    });
    sendSuccessResponse(res, 'Access code rotated', profile);
  } catch (e) { next(e); }
};