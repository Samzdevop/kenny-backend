import { Router } from 'express';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';
import { acceptAppointment, cancelAppointment, completeAppointment, createAppointment, getAppointment, issueVideoToken, listAppointments, rejectAppointment } from '../contollers/appointment.controller';


export const appointmentRouter = Router();

appointmentRouter.use(authenticateJWT);

appointmentRouter.post('/', requireRoles(['USER']), createAppointment);
appointmentRouter.get('/', listAppointments);
appointmentRouter.get('/:id', getAppointment);

appointmentRouter.patch('/:id/accept',   requireRoles(['MEDICAL_PERSONNEL']), acceptAppointment);
appointmentRouter.patch('/:id/reject',   requireRoles(['MEDICAL_PERSONNEL']), rejectAppointment);
appointmentRouter.patch('/:id/complete', requireRoles(['MEDICAL_PERSONNEL']), completeAppointment);
appointmentRouter.patch('/:id/cancel',   cancelAppointment);

appointmentRouter.post('/:id/video-token', issueVideoToken);