import { PrismaClient, Role, CustomerType, CustomerStatus, MovementType, ChallanStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // 1. Clean existing data
  await prisma.salesChallanItem.deleteMany({});
  await prisma.salesChallan.deleteMany({});
  await prisma.stockMovement.deleteMany({});
  await prisma.customerFollowUp.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Cleaned old database records.');

  // 2. Hash Password
  const hashedPassword = await bcrypt.hash('Admin@123', 10);

  // 3. Create Users
  const adminUser = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: 'admin@example.com',
      password: hashedPassword,
      role: Role.ADMIN
    }
  });

  const salesUser = await prisma.user.create({
    data: {
      name: 'Raj Patel (Sales)',
      email: 'sales@example.com',
      password: hashedPassword,
      role: Role.SALES
    }
  });

  const warehouseUser = await prisma.user.create({
    data: {
      name: 'Amit Sharma (Warehouse)',
      email: 'warehouse@example.com',
      password: hashedPassword,
      role: Role.WAREHOUSE
    }
  });

  const accountsUser = await prisma.user.create({
    data: {
      name: 'Sneha Shah (Accounts)',
      email: 'accounts@example.com',
      password: hashedPassword,
      role: Role.ACCOUNTS
    }
  });

  console.log('Seeded users.');

  // 4. Create Customers
  const customerAbc = await prisma.customer.create({
    data: {
      name: 'ABC Traders',
      mobile: '9876543210',
      email: 'abc@example.com',
      businessName: 'ABC Traders Private Limited',
      gstNumber: '24AAAAB1111A1Z1',
      customerType: CustomerType.WHOLESALE,
      status: CustomerStatus.ACTIVE,
      followUpDate: new Date('2026-08-15T00:00:00.000Z'),
      notes: 'Regular wholesale buyer for office stationery and equipment.'
    }
  });

  const customerShree = await prisma.customer.create({
    data: {
      name: 'Shree Distribution',
      mobile: '9822334455',
      email: 'shree@example.com',
      businessName: 'Shree Logistics & Distributors',
      gstNumber: '24BBBBB2222B2Z2',
      customerType: CustomerType.DISTRIBUTOR,
      status: CustomerStatus.ACTIVE,
      followUpDate: new Date('2026-08-20T00:00:00.000Z'),
      notes: 'Major distributor covering northern Gujarat state.'
    }
  });

  const customerPatel = await prisma.customer.create({
    data: {
      name: 'Patel Retail Mart',
      mobile: '9988776655',
      email: 'patel@example.com',
      businessName: 'Patel Retail Stores',
      gstNumber: null,
      customerType: CustomerType.RETAIL,
      status: CustomerStatus.LEAD,
      followUpDate: new Date('2026-08-12T00:00:00.000Z'),
      notes: 'Interested in retail groceries products. Contacted at store opening.'
    }
  });

  const customerGujarat = await prisma.customer.create({
    data: {
      name: 'Gujarat Wholesale Hub',
      mobile: '9123456789',
      email: 'gujarat@example.com',
      businessName: 'Gujarat Wholesale Hub Ltd',
      gstNumber: '24CCCCC3333C3Z3',
      customerType: CustomerType.WHOLESALE,
      status: CustomerStatus.INACTIVE,
      followUpDate: null,
      notes: 'No transactions in last 6 months. Inactivated for cleanup.'
    }
  });

  console.log('Seeded customers.');

  // 5. Seed Follow-ups
  await prisma.customerFollowUp.create({
    data: {
      customerId: customerPatel.id,
      note: 'Initial phone call. Expressed interest in wholesale pricing. Promised quote by tomorrow.',
      createdById: salesUser.id,
      createdAt: new Date('2026-08-10T10:00:00Z')
    }
  });

  await prisma.customerFollowUp.create({
    data: {
      customerId: customerAbc.id,
      note: 'Client requested pricing sheet for new range of wireless mouse. Sent pricing catalog.',
      createdById: salesUser.id,
      createdAt: new Date('2026-08-09T14:30:00Z')
    }
  });

  console.log('Seeded customer follow-ups.');

  // 6. Create Products
  const prodLaptopBag = await prisma.product.create({
    data: {
      name: 'Laptop Bag Premium',
      sku: 'LAP-BAG-001',
      category: 'Electronics Accessories',
      unitPrice: 800.00,
      currentStock: 20,
      minStockAlertQty: 10,
      location: 'Warehouse A - Shelf 2'
    }
  });

  const prodMouse = await prisma.product.create({
    data: {
      name: 'Wireless Mouse Pro',
      sku: 'WRL-MSE-002',
      category: 'Computer Peripherals',
      unitPrice: 500.00,
      currentStock: 20,
      minStockAlertQty: 5,
      location: 'Warehouse A - Shelf 3'
    }
  });

  const prodKeyboard = await prisma.product.create({
    data: {
      name: 'Mechanical Keyboard Blue Switch',
      sku: 'KEY-BRD-003',
      category: 'Computer Peripherals',
      unitPrice: 1200.00,
      currentStock: 8, // Low stock since min alert is 10
      minStockAlertQty: 10,
      location: 'Warehouse B - Row 1'
    }
  });

  const prodUsbCable = await prisma.product.create({
    data: {
      name: 'USB-C Fast Charging Cable 2m',
      sku: 'USB-CBL-004',
      category: 'Electronics Accessories',
      unitPrice: 150.00,
      currentStock: 0, // Out of stock
      minStockAlertQty: 5,
      location: 'Warehouse B - Row 2'
    }
  });

  const prodOfficeChair = await prisma.product.create({
    data: {
      name: 'Ergonomic Office Chair',
      sku: 'OFC-CHR-005',
      category: 'Office Furniture',
      unitPrice: 4500.00,
      currentStock: 52,
      minStockAlertQty: 10,
      location: 'Warehouse A - Floor Section 1'
    }
  });

  const prodPrinterPaper = await prisma.product.create({
    data: {
      name: 'A4 Printer Paper 500 Sheets',
      sku: 'PRN-PPR-006',
      category: 'Office Supplies',
      unitPrice: 300.00,
      currentStock: 12,
      minStockAlertQty: 5,
      location: 'Warehouse B - Shelf 5'
    }
  });

  console.log('Seeded products.');

  // 7. Seed Stock Movements (to match current stock levels)
  const productsWithStock = [
    { product: prodLaptopBag, qty: 20 },
    { product: prodMouse, qty: 20 },
    { product: prodKeyboard, qty: 8 },
    { product: prodOfficeChair, qty: 52 },
    { product: prodPrinterPaper, qty: 12 }
  ];

  for (const item of productsWithStock) {
    await prisma.stockMovement.create({
      data: {
        productId: item.product.id,
        quantityChanged: item.qty,
        type: MovementType.IN,
        reason: 'Initial setup stock ingestion',
        createdById: warehouseUser.id,
        createdAt: new Date('2026-08-01T09:00:00Z')
      }
    });
  }

  console.log('Seeded stock movements.');

  // 8. Seed Sales Challans (One DRAFT and One CONFIRMED)
  // Draft Challan (does not affect stock)
  const draftChallan = await prisma.salesChallan.create({
    data: {
      challanNumber: 'SC-2026-0001',
      customerId: customerAbc.id,
      status: ChallanStatus.DRAFT,
      totalQuantity: 5,
      createdById: salesUser.id,
      createdAt: new Date('2026-08-11T10:00:00Z'),
      items: {
        create: [
          {
            productId: prodLaptopBag.id,
            productNameSnapshot: prodLaptopBag.name,
            skuSnapshot: prodLaptopBag.sku,
            unitPriceSnapshot: prodLaptopBag.unitPrice,
            quantity: 2
          },
          {
            productId: prodMouse.id,
            productNameSnapshot: prodMouse.name,
            skuSnapshot: prodMouse.sku,
            unitPriceSnapshot: prodMouse.unitPrice,
            quantity: 3
          }
        ]
      }
    }
  });

  // Confirmed Challan (stock has been deducted already)
  // Let's record deduction: Shree Distribution bought 5 Wireless Mice and 2 Office Chairs.
  // This means stock levels in seed are already after deduction?
  // Let's assume stock in seed (15 and 50) is the CURRENT stock, and the confirmed challan was done earlier.
  // The confirmed challan had a stock deduction. Let's record the confirmed challan and its stock OUT movements.
  const confirmedChallan = await prisma.salesChallan.create({
    data: {
      challanNumber: 'SC-2026-0002',
      customerId: customerShree.id,
      status: ChallanStatus.CONFIRMED,
      totalQuantity: 7,
      createdById: salesUser.id,
      createdAt: new Date('2026-08-10T15:00:00Z'),
      items: {
        create: [
          {
            productId: prodMouse.id,
            productNameSnapshot: prodMouse.name,
            skuSnapshot: prodMouse.sku,
            unitPriceSnapshot: prodMouse.unitPrice,
            quantity: 5
          },
          {
            productId: prodOfficeChair.id,
            productNameSnapshot: prodOfficeChair.name,
            skuSnapshot: prodOfficeChair.sku,
            unitPriceSnapshot: prodOfficeChair.unitPrice,
            quantity: 2
          }
        ]
      }
    }
  });

  // Log stock out movements for the confirmed challan
  await prisma.stockMovement.create({
    data: {
      productId: prodMouse.id,
      quantityChanged: 5,
      type: MovementType.OUT,
      reason: `Sales Challan ${confirmedChallan.challanNumber}`,
      createdById: salesUser.id,
      createdAt: new Date('2026-08-10T15:00:00Z')
    }
  });

  await prisma.stockMovement.create({
    data: {
      productId: prodOfficeChair.id,
      quantityChanged: 2,
      type: MovementType.OUT,
      reason: `Sales Challan ${confirmedChallan.challanNumber}`,
      createdById: salesUser.id,
      createdAt: new Date('2026-08-10T15:00:00Z')
    }
  });

  console.log('Seeded sales challans & matched stock out movements.');
  console.log('Database seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
