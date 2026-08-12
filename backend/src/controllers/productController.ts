import { Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../types/express';
import { NotFoundError, ConflictError } from '../utils/errors';
import { parsePagination } from '../utils/pagination';

export const getProducts = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const search = (req.query.search as string) || '';
    const category = req.query.category as string || '';

    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { sku: { contains: search } }
      ];
    }

    if (category) {
      whereClause.category = category;
    }

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where: whereClause,
        orderBy: { name: 'asc' },
        skip,
        take: limit
      }),
      prisma.product.count({ where: whereClause })
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { name, sku, category, unitPrice, currentStock, minStockAlertQty, location } = req.body;

    // Check unique SKU
    const existing = await prisma.product.findUnique({
      where: { sku }
    });

    if (existing) {
      throw new ConflictError('A product with this SKU already exists');
    }

    const product = await prisma.$transaction(async (tx) => {
      const createdProduct = await tx.product.create({
        data: { name, sku, category, unitPrice, currentStock, minStockAlertQty, location }
      });

      if (currentStock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: createdProduct.id,
            quantityChanged: currentStock,
            type: 'IN',
            reason: 'Initial setup stock ingestion',
            createdById: req.user!.id
          }
        });
      }
      return createdProduct;
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (err) {
    next(err);
  }
};

export const getProductById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        stockMovements: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            createdBy: {
              select: {
                id: true,
                name: true,
                role: true
              }
            }
          }
        }
      }
    });

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, sku, category, unitPrice, minStockAlertQty, location } = req.body;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    // Check unique SKU if changed
    if (sku && sku !== product.sku) {
      const conflict = await prisma.product.findUnique({ where: { sku } });
      if (conflict) {
        throw new ConflictError('A product with this SKU already exists');
      }
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        name,
        sku,
        category,
        unitPrice,
        minStockAlertQty,
        location
      }
    });

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const [movementCount, challanItemCount] = await prisma.$transaction([
      prisma.stockMovement.count({ where: { productId: id } }),
      prisma.salesChallanItem.count({ where: { productId: id } })
    ]);
    if (movementCount > 0 || challanItemCount > 0) {
      throw new ConflictError('Product cannot be deleted because it has inventory or challan history');
    }

    await prisma.product.delete({ where: { id } });

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
