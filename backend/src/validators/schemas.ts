import { z } from 'zod';
import { Role, CustomerType, CustomerStatus, MovementType, ChallanStatus } from '@prisma/client';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export const createCustomerSchema = z.object({
  name: z.string().min(1, 'Customer name is required'),
  mobile: z.string().min(10, 'Mobile must be at least 10 characters'),
  email: z.string().email('Invalid email address'),
  businessName: z.string().min(1, 'Business name is required'),
  gstNumber: z.string()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST format (15 characters alphanumeric)')
    .optional()
    .or(z.literal('').transform(() => null))
    .nullable(),
  customerType: z.nativeEnum(CustomerType, { errorMap: () => ({ message: 'Invalid customer type' }) }),
  status: z.nativeEnum(CustomerStatus, { errorMap: () => ({ message: 'Invalid status' }) }).default(CustomerStatus.LEAD),
  followUpDate: z.preprocess((val) => {
    if (!val || val === '') return null;
    return new Date(val as string);
  }, z.date().nullable().optional()),
  notes: z.string().optional().nullable()
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const followUpSchema = z.object({
  note: z.string().min(5, 'Follow-up note must be at least 5 characters')
});

export const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(3, 'SKU must be at least 3 characters'),
  category: z.string().min(1, 'Category is required'),
  unitPrice: z.number().positive('Unit price must be positive'),
  currentStock: z.number().int().nonnegative('Current stock cannot be negative').default(0),
  minStockAlertQty: z.number().int().nonnegative('Minimum stock alert quantity cannot be negative').default(10),
  location: z.string().min(1, 'Location is required').default('Main Warehouse')
});

export const updateProductSchema = createProductSchema.partial();

export const stockAdjustmentSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
  reason: z.string().min(3, 'Reason must be at least 3 characters')
});

export const challanItemSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be a positive integer')
});

const challanItemsSchema = z.array(challanItemSchema)
  .min(1, 'At least one product item is required')
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.productId)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [index, 'productId'], message: 'Each product may appear only once in a challan' });
      }
      seen.add(item.productId);
    });
  });

export const createChallanSchema = z.object({
  customerId: z.string().uuid('Invalid customer ID'),
  items: challanItemsSchema,
  status: z.nativeEnum(ChallanStatus, { errorMap: () => ({ message: 'Invalid challan status' }) }).default(ChallanStatus.DRAFT)
});

export const updateChallanSchema = z.object({
  customerId: z.string().uuid('Invalid customer ID').optional(),
  items: challanItemsSchema.optional(),
  status: z.nativeEnum(ChallanStatus, { errorMap: () => ({ message: 'Invalid challan status' }) }).optional()
});
