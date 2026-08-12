import { Router } from 'express';
import { getInventoryList, getMovements, stockIn, stockOut } from '../controllers/inventoryController';
import { authenticate } from '../middleware/authMiddleware';
import { authorize } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validationMiddleware';
import { stockAdjustmentSchema } from '../validators/schemas';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getInventoryList);
router.get('/movements', getMovements);
router.post('/stock-in', authorize([Role.ADMIN, Role.WAREHOUSE]), validateBody(stockAdjustmentSchema), stockIn);
router.post('/stock-out', authorize([Role.ADMIN, Role.WAREHOUSE]), validateBody(stockAdjustmentSchema), stockOut);

export default router;
