import { Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { sendSuccessResponse } from '../utils/sendSuccessResponse';
import { BadRequestError } from '../errors/BadRequestError';
import { NotFoundError } from '../errors/NotFoundError';
import { ForbiddenError } from '../errors/ForbiddenError';
import { notify } from '../utils/notification.util';
import { generateAgoraToken, generateChannelName } from '../utils/agora.util';

const uid = (req: Request): string => (req.user as any).id;

/* POST /appointments  (patient only) */
export const createAppointment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patientId = uid(req);
    const { slotId, reason } = req.body;

    const slot = await prisma.availabilitySlot.findUnique({
      where: { id: slotId },
      include: { medicalPersonnel: { select: { id: true, fullName: true } } },
    });
    if (!slot) throw new NotFoundError('Slot not found');
    if (slot.startTime < new Date()) throw new BadRequestError('This slot is in the past');

    // ── ATOMIC LOCK ──
    // updateMany with isBooked:false in the WHERE means only ONE request can flip it.
    // Concurrent requests get count=0 and fail cleanly.
    const lock = await prisma.availabilitySlot.updateMany({
      where: { id: slotId, isBooked: false },
      data: { isBooked: true },
    });
    if (lock.count === 0) {
      throw new BadRequestError('This time slot has just been taken. Please pick another.');
    }

    let appointment;
    try {
      appointment = await prisma.appointment.create({
        data: {
          patientId,
          medicalPersonnelId: slot.medicalPersonnelId,
          slotId: slot.id,
          reason: reason ?? null,
          scheduledStart: slot.startTime,
          scheduledEnd: slot.endTime,
          status: 'PENDING',
        },
      });
    } catch (err) {
      // rollback the slot lock if appointment creation failed
      await prisma.availabilitySlot.update({
        where: { id: slotId },
        data: { isBooked: false },
      });
      throw err;
    }

    // notify doctor
    await notify({
      userId: slot.medicalPersonnelId,
      type: 'APPOINTMENT_REQUESTED',
      title: 'New appointment request',
      message: `A patient has requested a consultation on ${slot.startTime.toISOString()}.`,
      data: { appointmentId: appointment.id, slotId },
    });

    sendSuccessResponse(res, 'Appointment requested', appointment, 201);
  } catch (e) { next(e); }
};

/* GET /appointments — role-aware list */
export const listAppointments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = uid(req);
    const role = (req.user as any).role;
    const { status, upcoming } = req.query;

    const baseWhere: any = {};
    if (role === 'USER') baseWhere.patientId = userId;
    else if (role === 'MEDICAL_PERSONNEL') baseWhere.medicalPersonnelId = userId;
    else throw new ForbiddenError('Only patients and medical personnel have appointments');

    if (status) baseWhere.status = status;
    if (upcoming === 'true') baseWhere.scheduledStart = { gte: new Date() };

    const appointments = await prisma.appointment.findMany({
      where: baseWhere,
      include: {
        patient: { select: { id: true, fullName: true, avatar: true } },
        medicalPersonnel: { select: { id: true, fullName: true, avatar: true } },
        slot: true,
        prescriptions: true,
      },
      orderBy: { scheduledStart: 'desc' },
    });

    sendSuccessResponse(res, 'Appointments retrieved', appointments);
  } catch (e) { next(e); }
};

/* GET /appointments/:id */
export const getAppointment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = uid(req);
    const appt = await prisma.appointment.findUnique({
      where: { id: req.params.id as string },
      include: {
        patient: { select: { id: true, fullName: true, avatar: true, email: true } },
        medicalPersonnel: { select: { id: true, fullName: true, avatar: true } },
        slot: true,
        prescriptions: true,
      },
    });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.patientId !== userId && appt.medicalPersonnelId !== userId) {
      throw new ForbiddenError('Not your appointment');
    }
    sendSuccessResponse(res, 'Appointment retrieved', appt);
  } catch (e) { next(e); }
};

/* PATCH /appointments/:id/accept  (doctor only) */
export const acceptAppointment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctorId = uid(req);
    const appt = await prisma.appointment.findUnique({ where: { id: req.params.id  as string} });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.medicalPersonnelId !== doctorId) throw new ForbiddenError('Not your appointment');
    if (appt.status !== 'PENDING') throw new BadRequestError('Only pending appointments can be accepted');

    // slot is already locked from creation; just flip status
    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { status: 'ACCEPTED', acceptedAt: new Date() },
    });

    await notify({
      userId: appt.patientId,
      type: 'APPOINTMENT_ACCEPTED',
      title: 'Appointment accepted',
      message: `Your consultation is confirmed for ${appt.scheduledStart.toISOString()}.`,
      data: { appointmentId: appt.id },
    });

    sendSuccessResponse(res, 'Appointment accepted', updated);
  } catch (e) { next(e); }
};

/* PATCH /appointments/:id/reject  (doctor only) — frees the slot */
export const rejectAppointment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctorId = uid(req);
    const { rejectionReason } = req.body;

    const appt = await prisma.appointment.findUnique({ where: { id: req.params.id as string } });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.medicalPersonnelId !== doctorId) throw new ForbiddenError('Not your appointment');
    if (appt.status !== 'PENDING') throw new BadRequestError('Only pending appointments can be rejected');

    await prisma.$transaction([
      prisma.appointment.update({
        where: { id: appt.id },
        data: {
          status: 'REJECTED',
          rejectedAt: new Date(),
          rejectionReason: rejectionReason ?? null,
        },
      }),
      prisma.availabilitySlot.update({
        where: { id: appt.slotId },
        data: { isBooked: false },
      }),
    ]);

    await notify({
      userId: appt.patientId,
      type: 'APPOINTMENT_REJECTED',
      title: 'Appointment rejected',
      message: rejectionReason || 'The doctor declined this appointment.',
      data: { appointmentId: appt.id },
    });

    sendSuccessResponse(res, 'Appointment rejected');
  } catch (e) { next(e); }
};

/* PATCH /appointments/:id/cancel  (either party) — frees the slot */
export const cancelAppointment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = uid(req);
    const appt = await prisma.appointment.findUnique({ where: { id: req.params.id as string } });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.patientId !== userId && appt.medicalPersonnelId !== userId) {
      throw new ForbiddenError('Not your appointment');
    }
    if (['COMPLETED', 'CANCELLED_BY_PATIENT', 'CANCELLED_BY_DOCTOR', 'REJECTED'].includes(appt.status)) {
      throw new BadRequestError('Appointment cannot be cancelled in its current state');
    }

    const isPatient = appt.patientId === userId;
    const newStatus = isPatient ? 'CANCELLED_BY_PATIENT' : 'CANCELLED_BY_DOCTOR';

    await prisma.$transaction([
      prisma.appointment.update({
        where: { id: appt.id },
        data: { status: newStatus, cancelledAt: new Date(), cancelledBy: userId },
      }),
      prisma.availabilitySlot.update({
        where: { id: appt.slotId },
        data: { isBooked: false },
      }),
    ]);

    const otherParty = isPatient ? appt.medicalPersonnelId : appt.patientId;
    await notify({
      userId: otherParty,
      type: 'APPOINTMENT_CANCELLED',
      title: 'Appointment cancelled',
      message: `The appointment on ${appt.scheduledStart.toISOString()} was cancelled.`,
      data: { appointmentId: appt.id },
    });

    sendSuccessResponse(res, 'Appointment cancelled');
  } catch (e) { next(e); }
};

/* PATCH /appointments/:id/complete  (doctor only) */
export const completeAppointment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctorId = uid(req);
    const appt = await prisma.appointment.findUnique({ where: { id: req.params.id as string } });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.medicalPersonnelId !== doctorId) throw new ForbiddenError('Not your appointment');
    if (appt.status !== 'ACCEPTED') throw new BadRequestError('Only accepted appointments can be completed');

    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
    sendSuccessResponse(res, 'Appointment completed', updated);
  } catch (e) { next(e); }
};

/* POST /appointments/:id/video-token  (both parties) */
export const issueVideoToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = uid(req);
    const appt = await prisma.appointment.findUnique({ where: { id: req.params.id as string } });
    if (!appt) throw new NotFoundError('Appointment not found');
    if (appt.patientId !== userId && appt.medicalPersonnelId !== userId) {
      throw new ForbiddenError('Not your appointment');
    }
    if (appt.status !== 'ACCEPTED') {
      throw new BadRequestError('Video is only available for accepted appointments');
    }

    // allow joining 15 min before, until 30 min after end
    const now = Date.now();
    const start = appt.scheduledStart.getTime();
    const end = appt.scheduledEnd.getTime();
    const openAt = start - 15 * 60 * 1000;
    const closeAt = end + 30 * 60 * 1000;
    if (now < openAt || now > closeAt) {
      throw new BadRequestError(
        `Video call opens 15 min before start and closes 30 min after end. Window: ${new Date(openAt).toISOString()} – ${new Date(closeAt).toISOString()}`,
      );
    }

    // Reuse or create channel
    let channel = appt.agoraChannel;
    if (!channel) {
      channel = generateChannelName(appt.id);
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { agoraChannel: channel },
      });
    }

    // stable uid per party (must be > 0 for Agora)
    const isPatient = appt.patientId === userId;
    const agoraUid = isPatient ? 1 : 2;

    const { token, expiresAt } = generateAgoraToken(channel, agoraUid);

    sendSuccessResponse(res, 'Video token issued', {
      channel,
      token,
      uid: agoraUid,
      expiresAt,
      appId: process.env.AGORA_APP_ID,
      role: isPatient ? 'PATIENT' : 'DOCTOR',
    });
  } catch (e) { next(e); }
};