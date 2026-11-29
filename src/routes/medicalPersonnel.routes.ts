import { Router } from 'express';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';
import { accessPatientRecords, getMedicalPersonnelProfile, listAccessLogs } from '../contollers/medicalPersonnel.controller';


export const medicalPersonnelRouter = Router();

medicalPersonnelRouter.use(authenticateJWT, requireRoles(['MEDICAL_PERSONNEL']));

medicalPersonnelRouter.get(
    '/profile', 
    getMedicalPersonnelProfile
);

medicalPersonnelRouter.post(
    '/access', 
    accessPatientRecords
);

medicalPersonnelRouter.get(
    '/access-logs', 
    listAccessLogs
);