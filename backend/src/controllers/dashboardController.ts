import { Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../types/express';

export const getDashboardStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Core aggregations and counts
    const [
      totalCustomers,
      activeCustomers,
      totalProducts,
      products, // needed to calculate stock aggregation in memory
      totalDraftChallans,
      totalConfirmedChallans,
      todaysChallansCount
    ] = await prisma.$transaction([
      prisma.customer.count(),
      prisma.customer.count({ where: { status: 'ACTIVE' } }),
      prisma.product.count(),
      prisma.product.findMany({ select: { currentStock: true, minStockAlertQty: true, id: true, name: true, sku: true, location: true } }),
      prisma.salesChallan.count({ where: { status: 'DRAFT' } }),
      prisma.salesChallan.count({ where: { status: 'CONFIRMED' } }),
      prisma.salesChallan.count({
        where: {
          createdAt: {
            gte: today
          }
        }
      })
    ]);

    // Derived Product calculations
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStockUnits = 0;
    const lowStockProductsList: any[] = [];

    products.forEach((prod) => {
      totalStockUnits += prod.currentStock;
      if (prod.currentStock === 0) {
        outOfStockCount++;
        lowStockProductsList.push({ ...prod, stockStatus: 'OUT OF STOCK' });
      } else if (prod.currentStock <= prod.minStockAlertQty) {
        lowStockCount++;
        lowStockProductsList.push({ ...prod, stockStatus: 'LOW STOCK' });
      }
    });

    // 2. Fetch recent lists for dashboard panels
    const recentChallans = await prisma.salesChallan.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: {
          select: {
            name: true,
            businessName: true
          }
        }
      }
    });

    const upcomingFollowUps = await prisma.customer.findMany({
      where: {
        followUpDate: {
          gte: new Date()
        }
      },
      orderBy: { followUpDate: 'asc' },
      take: 5
    });

    const recentStockMovements = await prisma.stockMovement.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            name: true,
            sku: true
          }
        },
        createdBy: {
          select: {
            name: true
          }
        }
      }
    });

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalCustomers,
          activeCustomers,
          totalProducts,
          lowStockProducts: lowStockCount,
          outOfStockProducts: outOfStockCount,
          totalStockUnits,
          draftChallans: totalDraftChallans,
          confirmedChallans: totalConfirmedChallans,
          todaysChallans: todaysChallansCount
        },
        recentChallans,
        lowStockProductsList: lowStockProductsList.slice(0, 5),
        upcomingFollowUps,
        recentStockMovements
      }
    });
  } catch (err) {
    next(err);
  }
};
