import { NextFunction, Request, Response } from 'express';
import prisma from '../prisma';
import { sendSuccessResponse } from '../utils/sendSuccessResponse';
import { NotFoundError } from '../errors/NotFoundError';
import { ForbiddenError } from '../errors/ForbiddenError';
import { BadRequestError } from '../errors/BadRequestError';
import Logger from '../config/logger';
import { hasActiveGrant } from './accessRequest.controller';

const getUserId = (req: Request): string => (req.user as any)?.id;

export const getMedicalPersonnelProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req);
    const profile = await prisma.medicalPersonnelProfile.findUnique({
      where: { userId },
      include: { user: { select: { id: true, email: true, fullName: true, avatar: true, phone: true } } },
    });
    if (!profile) throw new NotFoundError('Medical personnel profile not found');
    sendSuccessResponse(res, 'Profile retrieved', profile);
  } catch (e) { next(e); }
};


export const accessPatientRecords = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const medicalPersonnelId = getUserId(req);
    const { patientId, accessCode } = req.body;

    if (!patientId || !accessCode) {
      throw new BadRequestError('patientId and accessCode are required');
    }

    const initialProfile = await prisma.patientProfile.findFirst({
  where: { patientId },
  include: { user: true },
});

if (!initialProfile) throw new ForbiddenError('Invalid patient ID or access code');

const grantOk = await hasActiveGrant(medicalPersonnelId, initialProfile.userId);
if (initialProfile.accessCode !== accessCode && !grantOk) {
  throw new ForbiddenError('Invalid patient ID or access code');
}
    
    const personnel = await prisma.medicalPersonnelProfile.findUnique({
      where: { userId: medicalPersonnelId },
    });
    if (!personnel) throw new ForbiddenError('Not a registered medical personnel');

    // (Recommended) Require verificationStatus = VERIFIED
    if (personnel.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenError('Your account must be verified before accessing patient records');
    }

    const profile = await prisma.patientProfile.findFirst({
      where: { patientId, accessCode },
      include: {
        user: {
          select: {
            id: true, email: true, fullName: true, avatar: true, phone: true, createdAt: true,
          },
        },
      },
    });

    if (!profile) {
      throw new ForbiddenError('Invalid patient ID or access code');
    }

    const patientUserId = profile.userId;

    const [medicalRecords, vitals, hospitalVisits, documents] = await Promise.all([
      prisma.medicalRecord.findMany({
        where: { patientId: patientUserId },
        include: { hospital: true, documents: true },
        orderBy: { recordDate: 'desc' },
      }),
      prisma.vitalRecord.findMany({
        where: { patientId: patientUserId },
        orderBy: { recordedAt: 'desc' },
        take: 100,
      }),
      prisma.hospitalVisit.findMany({
        where: { patientId: patientUserId },
        include: { hospital: true },
        orderBy: { visitDate: 'desc' },
      }),
      prisma.userDocument.findMany({
        where: { patientId: patientUserId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);


    await prisma.accessLog.create({
      data: {
        medicalPersonnelId,
        patientId: patientUserId,
        ipAddress: req.ip,
        userAgent: req.get('user-agent') ?? null,
      },
    });

    prisma.notification.create({
      data: {
        userId: patientUserId,
        type: 'PATIENT_ACCESSED',
        title: 'Your records were accessed',
        message: `A medical personnel from ${personnel.hospitalName} viewed your records.`,
        data: { hospitalName: personnel.hospitalName, accessedAt: new Date().toISOString() },
      },
    }).catch(err => Logger.error('Failed to notify patient access', err));

    sendSuccessResponse(res, 'Patient records retrieved', {
      profile: {
        patientId: profile.patientId,
        fullName: profile.user.fullName,
        email: profile.user.email,
        phone: profile.user.phone,
        avatar: profile.user.avatar,
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        address: profile.address,
        maritalStatus: profile.maritalStatus,
        bloodGroup: profile.bloodGroup,
        allergies: profile.allergies,
        healthConditions: profile.healthConditions,
        recentMedicalTests: profile.recentMedicalTests,
        medications: profile.medications,
        weight: profile.weight,
        height: profile.height,
      },
      medicalRecords,
      vitals,
      hospitalVisits,
      documents,
    });
  } catch (e) { next(e); }
};


export const listAccessLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const medicalPersonnelId = getUserId(req);
    const logs = await prisma.accessLog.findMany({
      where: { medicalPersonnelId },
      include: {
        patient: {
          select: {
            id: true,
            fullName: true,
            patientProfile: { select: { patientId: true } },
          },
        },
      },
      orderBy: { accessedAt: 'desc' },
      take: 200,
    });
    sendSuccessResponse(res, 'Access logs retrieved', logs);
  } catch (e) { next(e); }
};


/* GET /medical-personnel/search?q=&specialty=&facilityType=&page=&limit= */
export const searchPractitioners = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q, specialty, facilityType } = req.query;
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));

    const where: any = {
      verificationStatus: 'VERIFIED',
      user: { isVerified: true, isSuspended: false, isDeleted: false },
    };
    if (q) {
      where.OR = [
        { hospitalName: { contains: q as string, mode: 'insensitive' } },
        { specialty: { contains: q as string, mode: 'insensitive' } },
        { user: { fullName: { contains: q as string, mode: 'insensitive' } } },
      ];
    }
    if (specialty) where.specialty = { contains: specialty as string, mode: 'insensitive' };
    if (facilityType) where.facilityType = facilityType;

    const [total, items] = await Promise.all([
      prisma.medicalPersonnelProfile.count({ where }),
      prisma.medicalPersonnelProfile.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, fullName: true, avatar: true, email: false },
          },
          // expose next available slot
        },
      }),
    ]);

    // Attach next 3 available slots per practitioner
    const withSlots = await Promise.all(
      items.map(async (p) => {
        const slots = await prisma.availabilitySlot.findMany({
          where: { medicalPersonnelId: p.userId, isBooked: false, startTime: { gte: new Date() } },
          orderBy: { startTime: 'asc' },
          take: 3,
        });
        return { ...p, nextSlots: slots };
      }),
    );

    sendSuccessResponse(res, 'Practitioners found', {
      items: withSlots,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (e) { next(e); }
};