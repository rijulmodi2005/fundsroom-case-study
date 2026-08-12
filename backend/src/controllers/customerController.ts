import { Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../types/express';
import { NotFoundError, ConflictError, ValidationError } from '../utils/errors';
import { parsePagination } from '../utils/pagination';
import { CustomerStatus, CustomerType } from '@prisma/client';

export const getCustomers = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);
    const search = (req.query.search as string) || '';
    const status = req.query.status as any;
    const type = req.query.type as any;

    if (status && !Object.values(CustomerStatus).includes(status)) throw new ValidationError('Invalid customer status');
    if (type && !Object.values(CustomerType).includes(type)) throw new ValidationError('Invalid customer type');

    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { businessName: { contains: search } },
        { email: { contains: search } },
        { mobile: { contains: search } }
      ];
    }

    if (status) {
      whereClause.status = status;
    }

    if (type) {
      whereClause.customerType = type;
    }

    const [customers, total] = await prisma.$transaction([
      prisma.customer.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.customer.count({ where: whereClause })
    ]);

    res.status(200).json({
      success: true,
      data: customers,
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

export const createCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { name, mobile, email, businessName, gstNumber, customerType, status, followUpDate, notes } = req.body;

    // Check unique email/mobile conflicts
    const existing = await prisma.customer.findFirst({
      where: {
        OR: [
          { email },
          { mobile }
        ]
      }
    });

    if (existing) {
      throw new ConflictError('A customer with this email or mobile number already exists');
    }

    const customer = await prisma.customer.create({
      data: {
        name,
        mobile,
        email,
        businessName,
        gstNumber,
        customerType,
        status,
        followUpDate,
        notes
      }
    });

    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: customer
    });
  } catch (err) {
    next(err);
  }
};

export const getCustomerById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        followUps: {
          orderBy: { createdAt: 'desc' },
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

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    res.status(200).json({
      success: true,
      data: customer
    });
  } catch (err) {
    next(err);
  }
};

export const updateCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, mobile, email, businessName, gstNumber, customerType, status, followUpDate, notes } = req.body;

    const customer = await prisma.customer.findUnique({
      where: { id }
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // Check conflict if changing email or mobile
    if (email && email !== customer.email) {
      const conflict = await prisma.customer.findFirst({ where: { email } });
      if (conflict) throw new ConflictError('Email is already registered to another customer');
    }

    if (mobile && mobile !== customer.mobile) {
      const conflict = await prisma.customer.findFirst({ where: { mobile } });
      if (conflict) throw new ConflictError('Mobile number is already registered to another customer');
    }

    const updatedCustomer = await prisma.customer.update({
      where: { id },
      data: {
        name,
        mobile,
        email,
        businessName,
        gstNumber,
        customerType,
        status,
        followUpDate,
        notes
      }
    });

    res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data: updatedCustomer
    });
  } catch (err) {
    next(err);
  }
};

export const deleteCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const challanCount = await prisma.salesChallan.count({ where: { customerId: id } });
    if (challanCount > 0) {
      throw new ConflictError('Customer cannot be deleted because sales challans reference it');
    }

    await prisma.customer.delete({ where: { id } });

    res.status(200).json({
      success: true,
      message: 'Customer deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

export const addFollowUp = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { note } = req.body;

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const followUp = await prisma.customerFollowUp.create({
      data: {
        customerId: id,
        note,
        createdById: req.user!.id
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            role: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Follow-up note added successfully',
      data: followUp
    });
  } catch (err) {
    next(err);
  }
};
