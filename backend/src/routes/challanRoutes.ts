import { Router } from 'express';
import { getChallans, createChallan, getChallanById, updateChallan, confirmChallan, cancelChallan } from '../controllers/challanController';
import { authenticate } from '../middleware/authMiddleware';
import { authorize } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validationMiddleware';
import { createChallanSchema, updateChallanSchema } from '../validators/schemas';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getChallans);
router.post('/', authorize([Role.ADMIN, Role.SALES]), validateBody(createChallanSchema), createChallan);
router.get('/:id', getChallanById);
router.put('/:id', authorize([Role.ADMIN, Role.SALES]), validateBody(updateChallanSchema), updateChallan);
router.post('/:id/confirm', authorize([Role.ADMIN, Role.SALES]), confirmChallan);
router.post('/:id/cancel', authorize([Role.ADMIN, Role.SALES]), cancelChallan);

export default router;
