import { Router } from 'express';
import { getCustomers, createCustomer, getCustomerById, updateCustomer, deleteCustomer, addFollowUp } from '../controllers/customerController';
import { authenticate } from '../middleware/authMiddleware';
import { authorize } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validationMiddleware';
import { createCustomerSchema, updateCustomerSchema, followUpSchema } from '../validators/schemas';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getCustomers);
router.post('/', authorize([Role.ADMIN, Role.SALES]), validateBody(createCustomerSchema), createCustomer);
router.get('/:id', getCustomerById);
router.put('/:id', authorize([Role.ADMIN, Role.SALES]), validateBody(updateCustomerSchema), updateCustomer);
router.delete('/:id', authorize([Role.ADMIN]), deleteCustomer);
router.post('/:id/follow-ups', authorize([Role.ADMIN, Role.SALES]), validateBody(followUpSchema), addFollowUp);

export default router;
