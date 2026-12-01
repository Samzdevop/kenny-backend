import { Router } from 'express';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';
import { createPrescription, listDoctorPrescriptions, listPatientPrescriptions } from '../contollers/prescription.controller';


export const prescriptionRouter = Router();
prescriptionRouter.use(authenticateJWT);

prescriptionRouter.get('/patient', requireRoles(['USER']), listPatientPrescriptions);
prescriptionRouter.get('/doctor',  requireRoles(['MEDICAL_PERSONNEL']), listDoctorPrescriptions);
prescriptionRouter.post('/appointments/:id', requireRoles(['MEDICAL_PERSONNEL']), createPrescription);