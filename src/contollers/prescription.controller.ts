import { Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { sendSuccessResponse } from '../utils/sendSuccessResponse';
import { BadRequestError } from '../errors/BadRequestError';
import { NotFoundError } from '../errors/NotFoundError';
import { ForbiddenError } from '../errors/ForbiddenError';
import { notify } from '../utils/notification.util';

const uid = (req: Request): string => (req.user as any).id;

/* POST /appointments/:id/prescriptions   (doctor only, ACCEPTED only) */
export const createPrescription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctorId = uid(req);
    const { diagnosis, medications, notes } = req.body;

    if (!Array.isArray(medications) || medications.length === 0) {
      throw new BadRequestError('medications must be a non-empty array');
    }
    for (const m of medications) {
      if (!m.name) throw new BadRequestError('Each medication needs a name');
    }

    const appt = await prisma.appointment.findUnique({ where: { id: req.params.id as string } });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.medicalPersonnelId !== doctorId) throw new ForbiddenError('Not your appointment');
    if (!['ACCEPTED', 'COMPLETED'].includes(appt.status)) {
      throw new BadRequestError('Prescriptions can only be issued for accepted appointments');
    }

    const rx = await prisma.prescription.create({
      data: {
        appointmentId: appt.id,
        patientId: appt.patientId,
        medicalPersonnelId: doctorId,
        diagnosis: diagnosis ?? null,
        medications,
        notes: notes ?? null,
      },
    });

    await notify({
      userId: appt.patientId,
      type: 'PRESCRIPTION_ADDED',
      title: 'New prescription',
      message: 'Your doctor has issued a prescription.',
      data: { prescriptionId: rx.id, appointmentId: appt.id },
    });

    sendSuccessResponse(res, 'Prescription issued', rx, 201);
  } catch (e) { next(e); }
};

/* GET /patients/prescriptions */
export const listPatientPrescriptions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patientId = uid(req);
    const items = await prisma.prescription.findMany({
      where: { patientId },
      include: {
        medicalPersonnel: { select: { id: true, fullName: true, avatar: true } },
        appointment: { select: { id: true, scheduledStart: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
    sendSuccessResponse(res, 'Prescriptions retrieved', items);
  } catch (e) { next(e); }
};

/* GET /medical-personnel/prescriptions */
export const listDoctorPrescriptions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctorId = uid(req);
    const items = await prisma.prescription.findMany({
      where: { medicalPersonnelId: doctorId },
      include: { patient: { select: { id: true, fullName: true } } },
      orderBy: { issuedAt: 'desc' },
    });
    sendSuccessResponse(res, 'Prescriptions retrieved', items);
  } catch (e) { next(e); }
};