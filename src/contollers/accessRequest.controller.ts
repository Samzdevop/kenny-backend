import { Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { sendSuccessResponse } from '../utils/sendSuccessResponse';
import { BadRequestError } from '../errors/BadRequestError';
import { NotFoundError } from '../errors/NotFoundError';
import { ForbiddenError } from '../errors/ForbiddenError';
import { notify } from '../utils/notification.util';

const uid = (req: Request): string => (req.user as any).id;
const GRANT_HOURS = parseInt(process.env.ACCESS_GRANT_HOURS || '72', 10);

/* ================================================================
 * DOCTOR → PATIENT : create an access request
 * POST /medical-personnel/access-requests
 * ================================================================ */
export const createAccessRequest = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const medicalPersonnelId = uid(req);
    const { patientId, reason } = req.body;

    if (!patientId) {
      throw new BadRequestError('patientId is required');
    }

    // patientId here is the human-readable ID like "PAT-A1B2C3"
    const patientProfile = await prisma.patientProfile.findUnique({
      where: { patientId },
      include: { user: { select: { id: true, fullName: true, isSuspended: true, isDeleted: true } } },
    });
    if (!patientProfile) throw new NotFoundError('Patient not found');
    if (patientProfile.user.isSuspended || patientProfile.user.isDeleted) {
      throw new BadRequestError('Patient account is inactive');
    }

    // Prevent duplicate requests
    const existing = await prisma.accessRequest.findFirst({
      where: {
        medicalPersonnelId,
        patientId: patientProfile.userId,
        OR: [
          { status: 'PENDING' },
          { status: 'APPROVED', expiresAt: { gt: new Date() } },
        ],
      },
    });
    if (existing) {
      throw new BadRequestError(
        existing.status === 'PENDING'
          ? 'You already have a pending access request for this patient'
          : 'You already have active access to this patient',
      );
    }

    const created = await prisma.accessRequest.create({
      data: {
        medicalPersonnelId,
        patientId: patientProfile.userId,
        reason: reason ?? null,
      },
    });

    // Notify the patient (real-time + persisted)
    await notify({
      userId: patientProfile.userId,
      type: 'ACCESS_REQUEST_RECEIVED',
      title: 'Access request',
      message: `A medical professional has requested access to your records.${reason ? ` Reason: ${reason}` : ''}`,
      data: { accessRequestId: created.id },
      priority: 'HIGH',
    });

    sendSuccessResponse(res, 'Access request sent', created, 201);
  } catch (e) {
    next(e);
  }
};



export const listDoctorRequests = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const medicalPersonnelId = uid(req);
    const { status } = req.query;

    const items = await prisma.accessRequest.findMany({
      where: {
        medicalPersonnelId,
        ...(status ? { status: status as any } : {}),
      },
      include: {
        patient: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            patientProfile: { select: { patientId: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    sendSuccessResponse(res, 'Access requests retrieved', items);
  } catch (e) {
    next(e);
  }
};


export const listPatientRequests = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const patientId = uid(req);
    const { status } = req.query;

    const items = await prisma.accessRequest.findMany({
      where: {
        patientId,
        ...(status ? { status: status as any } : {}),
      },
      include: {
        medicalPersonnel: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            medicalPersonnelProfile: {
              select: { hospitalName: true, specialty: true, licenseNumber: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    sendSuccessResponse(res, 'Access requests retrieved', items);
  } catch (e) {
    next(e);
  }
};


export const approveRequest = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const patientId = uid(req);
    const r = await prisma.accessRequest.findUnique({ where: { id: req.params.id as string } });
    if (!r) throw new NotFoundError('Access request not found');
    if (r.patientId !== patientId) throw new ForbiddenError('Not your access request');
    if (r.status !== 'PENDING') throw new BadRequestError('Request is not pending');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + GRANT_HOURS * 60 * 60 * 1000);

    const updated = await prisma.accessRequest.update({
      where: { id: r.id },
      data: { status: 'APPROVED', grantedAt: now, expiresAt },
    });

    await notify({
      userId: r.medicalPersonnelId,
      type: 'ACCESS_REQUEST_APPROVED',
      title: 'Access granted',
      message: `You can now view this patient's records until ${expiresAt.toISOString()}.`,
      data: { accessRequestId: r.id, patientId: r.patientId, expiresAt },
    });

    sendSuccessResponse(res, 'Access granted', updated);
  } catch (e) {
    next(e);
  }
};

/* ================================================================
 * PATIENT : reject
 * PATCH /patients/access-requests/:id/reject
 * ================================================================ */
export const rejectRequest = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const patientId = uid(req);
    const { rejectionReason } = req.body;

    const r = await prisma.accessRequest.findUnique({ where: { id: req.params.id as string } });
    if (!r) throw new NotFoundError('Access request not found');
    if (r.patientId !== patientId) throw new ForbiddenError('Not your access request');
    if (r.status !== 'PENDING') throw new BadRequestError('Request is not pending');

    const updated = await prisma.accessRequest.update({
      where: { id: r.id },
      data: { status: 'REJECTED', rejectionReason: rejectionReason ?? null },
    });

    await notify({
      userId: r.medicalPersonnelId,
      type: 'ACCESS_REQUEST_REJECTED',
      title: 'Access denied',
      message: rejectionReason || 'The patient declined your access request.',
      data: { accessRequestId: r.id },
    });

    sendSuccessResponse(res, 'Request rejected', updated);
  } catch (e) {
    next(e);
  }
};

/* ================================================================
 * PATIENT : revoke an active grant
 * DELETE /patients/access-requests/:id
 * ================================================================ */
export const revokeGrant = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const patientId = uid(req);
    const r = await prisma.accessRequest.findUnique({ where: { id: req.params.id as string } });
    if (!r) throw new NotFoundError('Access request not found');
    if (r.patientId !== patientId) throw new ForbiddenError('Not your access request');
    if (r.status !== 'APPROVED') {
      throw new BadRequestError('Only approved grants can be revoked');
    }

    const updated = await prisma.accessRequest.update({
      where: { id: r.id },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    await notify({
      userId: r.medicalPersonnelId,
      type: 'ACCESS_REQUEST_REJECTED',
      title: 'Access revoked',
      message: 'The patient has revoked your access to their records.',
      data: { accessRequestId: r.id },
    });

    sendSuccessResponse(res, 'Access revoked', updated);
  } catch (e) {
    next(e);
  }
};


export const hasActiveGrant = async (
  medicalPersonnelId: string,
  patientId: string,
): Promise<boolean> => {
  const grant = await prisma.accessRequest.findFirst({
    where: {
      medicalPersonnelId,
      patientId,
      status: 'APPROVED',
      expiresAt: { gt: new Date() },
    },
  });
  return !!grant;
};