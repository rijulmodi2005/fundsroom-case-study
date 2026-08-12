import { Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../types/express';
import { NotFoundError, InsufficientStockError, ValidationError } from '../utils/errors';
import { parsePagination } from '../utils/pagination';
import { MovementType } from '@prisma/client';

export const getInventoryList = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const search = (req.query.search as string) || '';
    const status = req.query.status as string || ''; // IN_STOCK, LOW_STOCK, OUT_STOCK

    // We search across products table
    const whereClause: any = {};
    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { sku: { contains: search } }
      ];
    }

    // Load products
    const allProducts = await prisma.product.findMany({
      where: whereClause,
      orderBy: { name: 'asc' }
    });

    // Calculate statuses and filter
    const inventoryItems = allProducts.map((prod) => {
      let stockStatus = 'IN STOCK';
      if (prod.currentStock === 0) {
        stockStatus = 'OUT OF STOCK';
      } else if (prod.currentStock <= prod.minStockAlertQty) {
        stockStatus = 'LOW STOCK';
      }

      return {
        id: prod.id,
        name: prod.name,
        sku: prod.sku,
        category: prod.category,
        unitPrice: prod.unitPrice,
        currentStock: prod.currentStock,
        minStockAlertQty: prod.minStockAlertQty,
        location: prod.location,
        stockStatus
      };
    });

    let filteredItems = inventoryItems;
    if (status && !['IN STOCK', 'LOW STOCK', 'OUT OF STOCK', 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'].includes(status)) {
      throw new ValidationError('Invalid inventory status');
    }
    if (status) {
      filteredItems = inventoryItems.filter(item => item.stockStatus === status.replace('_', ' '));
    }

    // Paginate in-memory since status calculations are derived
    const total = filteredItems.length;
    const paginatedItems = filteredItems.slice(skip, skip + limit);

    res.status(200).json({
      success: true,
      data: paginatedItems,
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

export const getMovements = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const productId = req.query.productId as string;
    const type = req.query.type as any;

    const whereClause: any = {};
    if (productId) whereClause.productId = productId;
    if (type && !Object.values(MovementType).includes(type)) throw new ValidationError('Invalid movement type');
    if (type) whereClause.type = type;

    const [movements, total] = await prisma.$transaction([
      prisma.stockMovement.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          product: {
            select: {
              name: true,
              sku: true
            }
          },
          createdBy: {
            select: {
              name: true,
              role: true
            }
          }
        }
      }),
      prisma.stockMovement.count({ where: whereClause })
    ]);

    res.status(200).json({
      success: true,
      data: movements,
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

export const stockIn = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { productId, quantity, reason } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId }
      });

      if (!product) {
        throw new NotFoundError('Product not found');
      }

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          currentStock: {
            increment: quantity
          }
        }
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantityChanged: quantity,
          type: 'IN',
          reason,
          createdById: req.user!.id
        }
      });

      return { updatedProduct, movement };
    });

    res.status(200).json({
      success: true,
      message: `Successfully added ${quantity} units of ${result.updatedProduct.name} to stock`,
      data: result
    });
  } catch (err) {
    next(err);
  }
};

export const stockOut = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { productId, quantity, reason } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId }
      });

      if (!product) {
        throw new NotFoundError('Product not found');
      }

      if (product.currentStock < quantity) {
        throw new InsufficientStockError(`Insufficient stock for product ${product.name}`);
      }

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          currentStock: {
            decrement: quantity
          }
        }
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantityChanged: quantity,
          type: 'OUT',
          reason,
          createdById: req.user!.id
        }
      });

      return { updatedProduct, movement };
    });

    res.status(200).json({
      success: true,
      message: `Successfully removed ${quantity} units of ${result.updatedProduct.name} from stock`,
      data: result
    });
  } catch (err) {
    next(err);
  }
};
