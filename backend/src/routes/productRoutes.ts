import { Router } from 'express';
import { getProducts, createProduct, getProductById, updateProduct, deleteProduct } from '../controllers/productController';
import { authenticate } from '../middleware/authMiddleware';
import { authorize } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validationMiddleware';
import { createProductSchema, updateProductSchema } from '../validators/schemas';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getProducts);
router.post('/', authorize([Role.ADMIN, Role.WAREHOUSE]), validateBody(createProductSchema), createProduct);
router.get('/:id', getProductById);
router.put('/:id', authorize([Role.ADMIN, Role.WAREHOUSE]), validateBody(updateProductSchema), updateProduct);
router.delete('/:id', authorize([Role.ADMIN]), deleteProduct);

export default router;
