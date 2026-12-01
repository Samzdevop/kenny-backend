import { Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import { sendSuccessResponse } from '../utils/sendSuccessResponse';
import { BadRequestError } from '../errors/BadRequestError';
import { NotFoundError } from '../errors/NotFoundError';
import { ForbiddenError } from '../errors/ForbiddenError';

const uid = (req: Request): string => (req.user as any).id;

/* POST /medical-personnel/availability  — bulk create slots */
export const createSlots = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const medicalPersonnelId = uid(req);
    const slots: Array<{ startTime: string; endTime: string }> = req.body.slots ?? [];

    if (!slots.length) throw new BadRequestError('At least one slot is required');
    if (slots.length > 100) throw new BadRequestError('Max 100 slots per request');

    const now = new Date();

    // Validate
    for (const s of slots) {
      const start = new Date(s.startTime);
      const end = new Date(s.endTime);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new BadRequestError(`Invalid slot dates: ${JSON.stringify(s)}`);
      }
      if (end <= start) throw new BadRequestError('endTime must be after startTime');
      if (start < now) throw new BadRequestError('Cannot create slots in the past');
    }

    // createMany with skipDuplicates so re-running is safe
    const result = await prisma.availabilitySlot.createMany({
      data: slots.map((s) => ({
        medicalPersonnelId,
        startTime: new Date(s.startTime),
        endTime: new Date(s.endTime),
      })),
      skipDuplicates: true,
    });

    sendSuccessResponse(res, `${result.count} slot(s) created`, { created: result.count }, 201);
  } catch (e) { next(e); }
};

/* GET /medical-personnel/availability — my slots */
export const listMySlots = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const medicalPersonnelId = uid(req);
    const { from, to, includeBooked } = req.query;

    const slots = await prisma.availabilitySlot.findMany({
      where: {
        medicalPersonnelId,
        ...(from || to
          ? {
              startTime: {
                ...(from && { gte: new Date(from as string) }),
                ...(to && { lte: new Date(to as string) }),
              },
            }
          : {}),
        ...(includeBooked !== 'true' ? { isBooked: false } : {}),
      },
      include: {
        appointment: {
          select: {
            id: true,
            status: true,
            patient: { select: { id: true, fullName: true, avatar: true } },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });

    sendSuccessResponse(res, 'Slots retrieved', slots);
  } catch (e) { next(e); }
};

/* DELETE /medical-personnel/availability/:slotId */
export const deleteSlot = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const medicalPersonnelId = uid(req);
    const slot = await prisma.availabilitySlot.findUnique({
      where: { id: Array.isArray(req.params.slotId) ? req.params.slotId[0] : req.params.slotId },
    });
    if (!slot) throw new NotFoundError('Slot not found');
    if (slot.medicalPersonnelId !== medicalPersonnelId) {
      throw new ForbiddenError('Not your slot');
    }
    if (slot.isBooked) {
      throw new BadRequestError('Cannot delete a booked slot. Cancel the appointment first.');
    }
    await prisma.availabilitySlot.delete({ where: { id: slot.id } });
    sendSuccessResponse(res, 'Slot deleted');
  } catch (e) { next(e); }
};

/* GET /medical-personnel/:id/availability — public booking view */
export const listPublicSlots = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const slots = await prisma.availabilitySlot.findMany({
      where: {
        medicalPersonnelId: id,
        isBooked: false,
        startTime: { gte: new Date() },
      },
      orderBy: { startTime: 'asc' },
      take: 100,
    });
    sendSuccessResponse(res, 'Available slots', slots);
  } catch (e) { next(e); }
};