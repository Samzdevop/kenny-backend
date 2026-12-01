import { Router } from 'express';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';
import { createSlots, deleteSlot, listMySlots } from '../contollers/availability.controller';


export const availabilityRouter = Router();

availabilityRouter.use(authenticateJWT, requireRoles(['MEDICAL_PERSONNEL']));
availabilityRouter.post('/', createSlots);
availabilityRouter.get('/', listMySlots);
availabilityRouter.delete('/:slotId', deleteSlot);