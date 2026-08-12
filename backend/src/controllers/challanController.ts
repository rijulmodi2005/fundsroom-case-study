import { Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../types/express';
import { NotFoundError, InsufficientStockError, ValidationError, ConflictError } from '../utils/errors';
import { ChallanStatus, MovementType } from '@prisma/client';
import { parsePagination } from '../utils/pagination';

// Helper to generate the next unique challan number server-side
async function generateChallanNumber(tx: any): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `SC-${currentYear}-`;

  // Find the highest challan number in the database for the current year
  const lastChallan = await tx.salesChallan.findFirst({
    where: {
      challanNumber: {
        startsWith: prefix
      }
    },
    orderBy: {
      challanNumber: 'desc'
    },
    select: {
      challanNumber: true
    }
  });

  let nextSeq = 1;
  if (lastChallan) {
    const lastSeqStr = lastChallan.challanNumber.replace(prefix, '');
    const lastSeq = parseInt(lastSeqStr, 10);
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  // Format with padded sequence (e.g. SC-2026-0001)
  const paddedSeq = String(nextSeq).padStart(4, '0');
  return `${prefix}${paddedSeq}`;
}

export const getChallans = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const search = (req.query.search as string) || '';
    const status = req.query.status as any;
    const customerId = req.query.customerId as string;

    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { challanNumber: { contains: search } },
        { customer: { name: { contains: search } } },
        { customer: { businessName: { contains: search } } }
      ];
    }

    if (status && !Object.values(ChallanStatus).includes(status)) {
      throw new ValidationError('Invalid challan status');
    }
    if (status) {
      whereClause.status = status;
    }

    if (customerId) {
      whereClause.customerId = customerId;
    }

    const [challans, total] = await prisma.$transaction([
      prisma.salesChallan.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          customer: {
            select: {
              name: true,
              businessName: true
            }
          },
          createdBy: {
            select: {
              name: true
            }
          }
        }
      }),
      prisma.salesChallan.count({ where: whereClause })
    ]);

    res.status(200).json({
      success: true,
      data: challans,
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

export const createChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { customerId, items, status } = req.body; // status is DRAFT or CONFIRMED

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // Process creation inside a Prisma transaction
    const challan = await prisma.$transaction(async (tx) => {
      // 1. Generate Challan Number
      const challanNumber = await generateChallanNumber(tx);

      // 2. Fetch all products to create snapshots and check stock
      const productIds = items.map((i: any) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      if (products.length !== productIds.length) {
        throw new NotFoundError('One or more products could not be found');
      }

      // Check stock if CONFIRMED
      if (status === ChallanStatus.CONFIRMED) {
        for (const item of items) {
          const prod = products.find((p) => p.id === item.productId);
          if (!prod) throw new NotFoundError('Product not found during stock verification');

          if (prod.currentStock < item.quantity) {
            throw new InsufficientStockError(`Insufficient stock for product ${prod.name}`);
          }
        }
      }

      // 3. Create items snapshot data
      const totalQuantity = items.reduce((acc: number, item: any) => acc + item.quantity, 0);
      
      const challanItemsData = items.map((item: any) => {
        const prod = products.find((p) => p.id === item.productId)!;
        return {
          productId: item.productId,
          productNameSnapshot: prod.name,
          skuSnapshot: prod.sku,
          unitPriceSnapshot: prod.unitPrice,
          quantity: item.quantity
        };
      });

      // 4. Create the Challan record
      const createdChallan = await tx.salesChallan.create({
        data: {
          challanNumber,
          customerId,
          status,
          totalQuantity,
          createdById: req.user!.id,
          items: {
            create: challanItemsData
          }
        },
        include: {
          items: true
        }
      });

      // 5. If status is CONFIRMED: deduct stock and record stock movements
      if (status === ChallanStatus.CONFIRMED) {
        for (const item of items) {
          const prod = products.find((p) => p.id === item.productId)!;

          // Deduct stock
          await tx.product.update({
            where: { id: item.productId },
            data: {
              currentStock: {
                decrement: item.quantity
              }
            }
          });

          // Log stock OUT movement
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              quantityChanged: item.quantity,
              type: MovementType.OUT,
              reason: `Sales Challan ${challanNumber}`,
              createdById: req.user!.id
            }
          });
        }
      }

      return createdChallan;
    });

    res.status(201).json({
      success: true,
      message: `Sales Challan ${challan.challanNumber} created as ${status}`,
      data: challan
    });
  } catch (err) {
    next(err);
  }
};

export const getChallanById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const challan = await prisma.salesChallan.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            role: true
          }
        },
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!challan) {
      throw new NotFoundError('Sales Challan not found');
    }

    res.status(200).json({
      success: true,
      data: challan
    });
  } catch (err) {
    next(err);
  }
};

// Edit draft challan details
export const updateChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { customerId, items, status } = req.body;

    const existingChallan = await prisma.salesChallan.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!existingChallan) {
      throw new NotFoundError('Sales Challan not found');
    }

    if (existingChallan.status !== ChallanStatus.DRAFT) {
      throw new ValidationError('Only DRAFT challans can be edited');
    }

    const updatedChallan = await prisma.$transaction(async (tx) => {
      // 1. Fetch customer details
      const targetCustomerId = customerId || existingChallan.customerId;
      const customer = await tx.customer.findUnique({ where: { id: targetCustomerId } });
      if (!customer) {
        throw new NotFoundError('Customer not found');
      }

      // If items are modified
      let finalItems = existingChallan.items;
      let totalQuantity = existingChallan.totalQuantity;

      if (items && items.length > 0) {
        // Delete old items
        await tx.salesChallanItem.deleteMany({ where: { challanId: id } });

        // Fetch products
        const productIds = items.map((i: any) => i.productId);
        const products = await tx.product.findMany({
          where: { id: { in: productIds } }
        });

        if (products.length !== productIds.length) {
          throw new NotFoundError('One or more products could not be found');
        }

        // Verify stock if confirming now
        const targetStatus = status || existingChallan.status;
        if (targetStatus === ChallanStatus.CONFIRMED) {
          for (const item of items) {
            const prod = products.find((p) => p.id === item.productId);
            if (!prod) throw new NotFoundError('Product not found during stock verification');

            if (prod.currentStock < item.quantity) {
              throw new InsufficientStockError(`Insufficient stock for product ${prod.name}`);
            }
          }
        }

        // Create new snapshots
        totalQuantity = items.reduce((acc: number, item: any) => acc + item.quantity, 0);
        const newItemsData = items.map((item: any) => {
          const prod = products.find((p) => p.id === item.productId)!;
          return {
            challanId: id,
            productId: item.productId,
            productNameSnapshot: prod.name,
            skuSnapshot: prod.sku,
            unitPriceSnapshot: prod.unitPrice,
            quantity: item.quantity
          };
        });

        await tx.salesChallanItem.createMany({
          data: newItemsData
        });

        // If CONFIRMED, deduct stock and record movements
        if (targetStatus === ChallanStatus.CONFIRMED) {
          for (const item of items) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                currentStock: {
                  decrement: item.quantity
                }
              }
            });

            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantityChanged: item.quantity,
                type: MovementType.OUT,
                reason: `Sales Challan ${existingChallan.challanNumber}`,
                createdById: req.user!.id
              }
            });
          }
        }
      } else {
        // Items not changed, but status is updated to CONFIRMED
        const targetStatus = status || existingChallan.status;
        if (targetStatus === ChallanStatus.CONFIRMED && existingChallan.status === ChallanStatus.DRAFT) {
          const productIds = existingChallan.items.map((i) => i.productId).filter(Boolean) as string[];
          const products = await tx.product.findMany({
            where: { id: { in: productIds } }
          });

          // Check stocks
          for (const item of existingChallan.items) {
            if (!item.productId) throw new ValidationError('Cannot confirm challan: product no longer exists');
            const prod = products.find((p) => p.id === item.productId);
            if (!prod) throw new NotFoundError('Product not found during stock verification');

            if (prod.currentStock < item.quantity) {
              throw new InsufficientStockError(`Insufficient stock for product ${prod.name}`);
            }
          }

          // Deduct stock
          for (const item of existingChallan.items) {
            await tx.product.update({
              where: { id: item.productId! },
              data: {
                currentStock: {
                  decrement: item.quantity
                }
              }
            });

            await tx.stockMovement.create({
              data: {
                productId: item.productId!,
                quantityChanged: item.quantity,
                type: MovementType.OUT,
                reason: `Sales Challan ${existingChallan.challanNumber}`,
                createdById: req.user!.id
              }
            });
          }
        }
      }

      // Update main challan details
      return await tx.salesChallan.update({
        where: { id },
        data: {
          customerId: targetCustomerId,
          status: status || existingChallan.status,
          totalQuantity
        },
        include: {
          items: true
        }
      });
    });

    res.status(200).json({
      success: true,
      message: `Sales Challan ${updatedChallan.challanNumber} updated successfully`,
      data: updatedChallan
    });
  } catch (err) {
    next(err);
  }
};

// Confirm a Draft Challan
export const confirmChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const challan = await prisma.salesChallan.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!challan) {
      throw new NotFoundError('Sales Challan not found');
    }

    if (challan.status !== ChallanStatus.DRAFT) {
      throw new ValidationError('Only DRAFT challans can be confirmed');
    }

    const confirmed = await prisma.$transaction(async (tx) => {
      // 1. Fetch product IDs
      const productIds = challan.items.map((item) => item.productId).filter(Boolean) as string[];
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      // 2. Validate current stock availability for all products
      for (const item of challan.items) {
        if (!item.productId) {
          throw new ValidationError(`Product snapshot SKU ${item.skuSnapshot} no longer exists in catalog`);
        }

        const prod = products.find((p) => p.id === item.productId);
        if (!prod) {
          throw new NotFoundError(`Product ${item.productNameSnapshot} not found`);
        }

        if (prod.currentStock < item.quantity) {
          throw new InsufficientStockError(`Insufficient stock for product ${prod.name}`);
        }
      }

      // 3. Perform deductions and log stock OUT movements
      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId! },
          data: {
            currentStock: {
              decrement: item.quantity
            }
          }
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId!,
            quantityChanged: item.quantity,
            type: MovementType.OUT,
            reason: `Sales Challan ${challan.challanNumber}`,
            createdById: req.user!.id
          }
        });
      }

      // 4. Update status to CONFIRMED
      return await tx.salesChallan.update({
        where: { id },
        data: {
          status: ChallanStatus.CONFIRMED
        },
        include: {
          items: true
        }
      });
    });

    res.status(200).json({
      success: true,
      message: `Sales Challan ${confirmed.challanNumber} has been successfully confirmed and stock updated`,
      data: confirmed
    });
  } catch (err) {
    next(err);
  }
};

// Cancel a Challan (if confirmed, reverses stock + creates compensating Stock IN records)
export const cancelChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const challan = await prisma.salesChallan.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!challan) {
      throw new NotFoundError('Sales Challan not found');
    }

    if (challan.status === ChallanStatus.CANCELLED) {
      throw new ValidationError('Challan is already cancelled');
    }

    const cancelled = await prisma.$transaction(async (tx) => {
      // If the challan was CONFIRMED, we must return the items back to stock
      if (challan.status === ChallanStatus.CONFIRMED) {
        for (const item of challan.items) {
          if (item.productId) {
            // Restore stock
            await tx.product.update({
              where: { id: item.productId },
              data: {
                currentStock: {
                  increment: item.quantity
                }
              }
            });

            // Log stock IN movement
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantityChanged: item.quantity,
                type: MovementType.IN,
                reason: `Sales Challan Cancellation ${challan.challanNumber}`,
                createdById: req.user!.id
              }
            });
          }
        }
      }

      // Update status to CANCELLED
      return await tx.salesChallan.update({
        where: { id },
        data: {
          status: ChallanStatus.CANCELLED
        },
        include: {
          items: true
        }
      });
    });

    res.status(200).json({
      success: true,
      message: `Sales Challan ${cancelled.challanNumber} has been cancelled successfully`,
      data: cancelled
    });
  } catch (err) {
    next(err);
  }
};
