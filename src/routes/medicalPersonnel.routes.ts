import { Router } from 'express';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';
import { accessPatientRecords, getMedicalPersonnelProfile, listAccessLogs, searchPractitioners } from '../contollers/medicalPersonnel.controller';
import { createAccessRequest, listDoctorRequests } from '../contollers/accessRequest.controller';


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


medicalPersonnelRouter.get('/search', searchPractitioners);

// doctor-only
medicalPersonnelRouter.post('/access-requests', createAccessRequest);
medicalPersonnelRouter.get('/access-requests',  listDoctorRequests);