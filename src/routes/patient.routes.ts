import { Router } from 'express';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';
import { validateRequest } from '../middlewares/validateRequest.middleware';
import { uploadAvatar, uploadDocument } from '../config/upload';
import { addHospitalVisit, addMedicalRecord, addVital, deleteMedicalRecord, deleteUserDocument, deleteVital, getPatientProfile, listHospitalVisits, listMedicalRecords, listUserDocuments, listVitals, removeAvatar, updateAvatar, updateMedicalRecord, updateVital, uploadUserDocument, upsertPatientProfile } from '../contollers/patient.controller';
import { hospitalVisitSchema, medicalRecordSchema, updatePatientProfileSchema, vitalRecordSchema } from '../schemas/patient.schemas';
import { approveRequest, listPatientRequests, rejectRequest, revokeGrant } from '../contollers/accessRequest.controller';

export const patientRouter = Router();

patientRouter.use(authenticateJWT, requireRoles(['USER']));


patientRouter.get(
    '/profile', 
    getPatientProfile
);

patientRouter.put(
    '/profile', 
    validateRequest(updatePatientProfileSchema), 
    upsertPatientProfile
);


patientRouter.put(
    '/avatar', uploadAvatar.single('avatar'), 
    updateAvatar
);


patientRouter.delete(
    '/avatar', 
    removeAvatar
);


patientRouter.get(
    '/documents', 
    listUserDocuments
);
patientRouter.post(
    '/documents', 
    uploadDocument.single('document'), 
    uploadUserDocument
);
patientRouter.delete(
    '/documents/:id', 
    deleteUserDocument
);


patientRouter.get(
    '/medical-records', 
    listMedicalRecords
);
patientRouter.post(
    '/medical-records', 
    validateRequest(medicalRecordSchema), 
    addMedicalRecord
);

patientRouter.put(
    '/medical-records/:id', 
    updateMedicalRecord
);

patientRouter.delete(
    '/medical-records/:id', 
    deleteMedicalRecord
);


patientRouter.get(
    '/vitals', 
    listVitals
);

patientRouter.post(
    '/vitals', 
    validateRequest(vitalRecordSchema), 
    addVital
);

patientRouter.put(
    '/vitals/:id', 
    updateVital
);
patientRouter.delete(
    '/vitals/:id', 
    deleteVital
);


patientRouter.get(
    '/hospital-visits', 
    listHospitalVisits
);

patientRouter.post(
    '/hospital-visits',
    validateRequest(hospitalVisitSchema), 
    addHospitalVisit
);


patientRouter.get('/access-requests', listPatientRequests);
patientRouter.patch('/access-requests/:id/approve', approveRequest);
patientRouter.patch('/access-requests/:id/reject',  rejectRequest);
patientRouter.delete('/access-requests/:id',        revokeGrant);