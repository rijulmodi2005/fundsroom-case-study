import app from '../src/app';
import prisma from '../src/config/db';
import { Server } from 'http';
import * as bcrypt from 'bcryptjs';

const PORT = 5001;
const BASE_URL = `http://localhost:${PORT}/api`;

async function runTests() {
  console.log('\n==================================================');
  console.log('🧪 RUNNING END-TO-END INTEGRATION TESTS...');
  console.log('==================================================\n');

  let server: Server;
  
  // Start temporary test server
  await new Promise<void>((resolve) => {
    server = app.listen(PORT, () => {
      console.log(`📡 Test server running on port ${PORT}...`);
      resolve();
    });
  });

  try {
    // 1. Reset DB state
    console.log('🧹 Preparing test database state...');
    await prisma.salesChallanItem.deleteMany({});
    await prisma.salesChallan.deleteMany({});
    await prisma.stockMovement.deleteMany({});
    await prisma.customerFollowUp.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.customer.deleteMany({});
    await prisma.user.deleteMany({});

    // Hash test password
    const hashedPassword = await bcrypt.hash('Admin@123', 10);

    // Create test accounts
    const admin = await prisma.user.create({
      data: { name: 'Admin', email: 'admin@test.com', password: hashedPassword, role: 'ADMIN' }
    });
    const sales = await prisma.user.create({
      data: { name: 'Sales', email: 'sales@test.com', password: hashedPassword, role: 'SALES' }
    });
    const warehouse = await prisma.user.create({
      data: { name: 'Warehouse', email: 'warehouse@test.com', password: hashedPassword, role: 'WAREHOUSE' }
    });
    const accounts = await prisma.user.create({
      data: { name: 'Accounts', email: 'accounts@test.com', password: hashedPassword, role: 'ACCOUNTS' }
    });

    console.log('✓ Test users provisioned.');

    // 2. Test Login & JWT retrieval
    console.log('\n🔑 Testing Authentication endpoints...');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@test.com', password: 'Admin@123' })
    });
    const loginJson: any = await loginRes.json();
    
    if (loginRes.status !== 200 || !loginJson.success || !loginJson.data.token) {
      throw new Error(`Login failed! Status: ${loginRes.status}, Message: ${loginJson.message}`);
    }
    const adminToken = loginJson.data.token;
    console.log('✓ Admin login successful. Token acquired.');

    // Sales token
    const salesLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sales@test.com', password: 'Admin@123' })
    });
    const salesLoginJson: any = await salesLoginRes.json();
    const salesToken = salesLoginJson.data.token;
    console.log('✓ Sales login successful. Token acquired.');

    // Warehouse token
    const warehouseLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'warehouse@test.com', password: 'Admin@123' })
    });
    const warehouseLoginJson: any = await warehouseLoginRes.json();
    const warehouseToken = warehouseLoginJson.data.token;
    console.log('✓ Warehouse login successful. Token acquired.');

    // 3. Test RBAC permissions
    console.log('\n🔒 Testing Role-Based Access Control (RBAC) restrictions...');
    // Try to create customer using WAREHOUSE token (should fail 403)
    const failCustomerRes = await fetch(`${BASE_URL}/customers`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${warehouseToken}`
      },
      body: JSON.stringify({
        name: 'Forbidden Cust', mobile: '9999999999', email: 'forbid@test.com',
        businessName: 'No Biz', customerType: 'RETAIL', status: 'LEAD'
      })
    });
    if (failCustomerRes.status !== 403) {
      throw new Error(`RBAC failure! Warehouse user was allowed to create a customer. Status code: ${failCustomerRes.status}`);
    }
    console.log('✓ RBAC blocked Warehouse user from creating a customer (403 Forbidden).');

    // 4. Test Customer CRUD
    console.log('\n👥 Testing Customer CRM routes...');
    const createCustRes = await fetch(`${BASE_URL}/customers`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${salesToken}`
      },
      body: JSON.stringify({
        name: 'Hindustan Suppliers',
        mobile: '9876543210',
        email: 'hindustan@test.com',
        businessName: 'Hindustan Suppliers Pvt Ltd',
        gstNumber: '24AAAAB1111A1Z1',
        customerType: 'WHOLESALE',
        status: 'ACTIVE',
        notes: 'Premium wholesaler'
      })
    });
    const createCustJson: any = await createCustRes.json();
    if (createCustRes.status !== 201 || !createCustJson.success) {
      throw new Error(`Customer creation failed! Message: ${createCustJson.message}`);
    }
    const customerId = createCustJson.data.id;
    console.log(`✓ Customer created successfully. ID: ${customerId}`);

    // Add follow-up note
    const followUpRes = await fetch(`${BASE_URL}/customers/${customerId}/follow-ups`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${salesToken}`
      },
      body: JSON.stringify({ note: 'Called client. Re-confirmed delivery requirements for tomorrow.' })
    });
    const followUpJson: any = await followUpRes.json();
    if (followUpRes.status !== 201) {
      throw new Error(`Follow up creation failed! Status: ${followUpRes.status}`);
    }
    console.log('✓ Customer CRM follow-up note added successfully.');

    // 5. Test Product CRUD
    console.log('\n📦 Testing Product Management routes...');
    const createProdRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Wireless Mouse',
        sku: 'WRL-MSE-101',
        category: 'Computer Peripherals',
        unitPrice: 600.00,
        currentStock: 10,
        minStockAlertQty: 5,
        location: 'Aisle B - Bin 4'
      })
    });
    const createProdJson: any = await createProdRes.json();
    if (createProdRes.status !== 201) {
      throw new Error(`Product creation failed! Status: ${createProdRes.status}`);
    }
    const product1Id = createProdJson.data.id;
    console.log(`✓ Product Wireless Mouse created. ID: ${product1Id}`);

    // Create secondary product
    const createProd2Res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'HDMI Cable 3m',
        sku: 'HDM-CBL-102',
        category: 'Electronics Accessories',
        unitPrice: 200.00,
        currentStock: 2,
        minStockAlertQty: 5,
        location: 'Aisle C - Bin 2'
      })
    });
    const createProd2Json: any = await createProd2Res.json();
    const product2Id = createProd2Json.data.id;
    console.log(`✓ Product HDMI Cable created. ID: ${product2Id}`);

    // Try creating duplicate SKU (should fail 409)
    const dupSkuRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: 'Mouse Duplicate',
        sku: 'WRL-MSE-101',
        category: 'Computer Peripherals',
        unitPrice: 650.00
      })
    });
    if (dupSkuRes.status !== 409) {
      throw new Error(`Duplicate SKU check failed! Allowed creation. Status: ${dupSkuRes.status}`);
    }
    console.log('✓ Duplicate SKU validation rejected correctly (409 Conflict).');

    // 6. Test Inventory Adjustment
    console.log('\n📊 Testing Inventory Stock Management...');
    // Stock IN as WAREHOUSE
    const stockInRes = await fetch(`${BASE_URL}/inventory/stock-in`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${warehouseToken}`
      },
      body: JSON.stringify({
        productId: product1Id,
        quantity: 5,
        reason: 'Shipment received from supplier'
      })
    });
    const stockInJson: any = await stockInRes.json();
    if (stockInRes.status !== 200) {
      throw new Error(`Stock IN failed! Status: ${stockInRes.status}`);
    }
    // Verify stock is now 15 (10 initial + 5 IN)
    const checkProdRes = await fetch(`${BASE_URL}/products/${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const checkProdJson: any = await checkProdRes.json();
    if (checkProdJson.data.currentStock !== 15) {
      throw new Error(`Stock IN deduction mismatch! Expected 15, got ${checkProdJson.data.currentStock}`);
    }
    console.log('✓ Stock IN adjusted successfully. Current Stock = 15.');

    // Manual stock OUT with insufficient stock (should fail 400)
    const stockOutFailRes = await fetch(`${BASE_URL}/inventory/stock-out`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${warehouseToken}`
      },
      body: JSON.stringify({
        productId: product1Id,
        quantity: 20, // requested 20, we have 15
        reason: 'Damaged items clearance'
      })
    });
    const stockOutFailJson: any = await stockOutFailRes.json();
    if (stockOutFailRes.status !== 400 || stockOutFailJson.success) {
      throw new Error(`Stock OUT insufficient check failed! Status: ${stockOutFailRes.status}`);
    }
    console.log('✓ Stock OUT insufficient check rejected correctly (400 Bad Request).');

    // 7. Test Sales Challan - Create Draft
    console.log('\n📄 Testing Sales Challan Draft Workflows...');
    const createChallanRes = await fetch(`${BASE_URL}/challans`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${salesToken}`
      },
      body: JSON.stringify({
        customerId: customerId,
        status: 'DRAFT',
        items: [
          { productId: product1Id, quantity: 5 },
          { productId: product2Id, quantity: 1 }
        ]
      })
    });
    const createChallanJson: any = await createChallanRes.json();
    if (createChallanRes.status !== 201) {
      throw new Error(`Challan creation failed! Status: ${createChallanRes.status}`);
    }
    const challanId = createChallanJson.data.id;
    const challanNo = createChallanJson.data.challanNumber;
    console.log(`✓ Challan Draft created successfully. Challan Number: ${challanNo}`);

    // Verify stock did NOT decrease for DRAFT status
    const checkProd1DraftRes = await fetch(`${BASE_URL}/products/${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const checkProd1DraftJson: any = await checkProd1DraftRes.json();
    if (checkProd1DraftJson.data.currentStock !== 15) {
      throw new Error(`Draft challan reduced stock! Wireless Mouse stock changed: ${checkProd1DraftJson.data.currentStock}`);
    }
    console.log('✓ Confirmed: DRAFT challan did NOT reduce stock levels.');

    // 8. Test Sales Challan - Confirm with Insufficient Stock (rollback testing)
    console.log('\n🛡️ Testing Challan Confirmation Stock Transactions & Rollback...');
    // Create another challan requiring 3 units of HDMI Cable (we only have 2 in stock)
    const badChallanRes = await fetch(`${BASE_URL}/challans`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${salesToken}`
      },
      body: JSON.stringify({
        customerId: customerId,
        status: 'DRAFT',
        items: [
          { productId: product1Id, quantity: 2 },
          { productId: product2Id, quantity: 3 } // requested 3, stock is 2
        ]
      })
    });
    const badChallanJson: any = await badChallanRes.json();
    const badChallanId = badChallanJson.data.id;

    // Try to confirm this bad challan (should fail stock check)
    const confirmBadRes = await fetch(`${BASE_URL}/challans/${badChallanId}/confirm`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${salesToken}` }
    });
    const confirmBadJson: any = await confirmBadRes.json();
    
    if (confirmBadRes.status !== 400 || confirmBadJson.success) {
      throw new Error(`Insufficient stock confirmation was not blocked! Status: ${confirmBadRes.status}`);
    }
    console.log(`✓ Confirmation blocked correctly: "${confirmBadJson.message}"`);

    // Verify database transaction rollback works: check that product1 (Wireless Mouse) stock was NOT partially deducted
    const checkProd1RollbackRes = await fetch(`${BASE_URL}/products/${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const checkProd1RollbackJson: any = await checkProd1RollbackRes.json();
    if (checkProd1RollbackJson.data.currentStock !== 15) {
      throw new Error(`Transaction Rollback failed! Wireless Mouse stock was partially reduced to ${checkProd1RollbackJson.data.currentStock}`);
    }
    console.log('✓ Confirmed: Transaction fully rolled back. No partial stock deduction occurred.');

    // 9. Test Sales Challan - Confirm with Sufficient Stock
    console.log('\n📦 Testing Challan Confirmation with Sufficient Stock...');
    // Confirm the original draft challan (Wireless Mouse: 5, HDMI Cable: 1)
    const confirmGoodRes = await fetch(`${BASE_URL}/challans/${challanId}/confirm`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${salesToken}` }
    });
    const confirmGoodJson: any = await confirmGoodRes.json();
    if (confirmGoodRes.status !== 200 || !confirmGoodJson.success) {
      throw new Error(`Challan confirmation failed! Message: ${confirmGoodJson.message}`);
    }
    console.log('✓ Challan confirmed successfully.');

    // Verify stock levels decreased correctly
    const finalProd1Res = await fetch(`${BASE_URL}/products/${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const finalProd1Json: any = await finalProd1Res.json();
    if (finalProd1Json.data.currentStock !== 10) { // 15 - 5
      throw new Error(`Deduction failed! Wireless Mouse stock is ${finalProd1Json.data.currentStock}, expected 10`);
    }

    const finalProd2Res = await fetch(`${BASE_URL}/products/${product2Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const finalProd2Json: any = await finalProd2Res.json();
    if (finalProd2Json.data.currentStock !== 1) { // 2 - 1
      throw new Error(`Deduction failed! HDMI Cable stock is ${finalProd2Json.data.currentStock}, expected 1`);
    }
    console.log('✓ Confirmed: Stock levels successfully decreased for all items.');

    // Verify stock movement logs contain the OUT logs
    const movementsRes = await fetch(`${BASE_URL}/inventory/movements?productId=${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const movementsJson: any = await movementsRes.json();
    const outMovement = movementsJson.data.find((m: any) => m.type === 'OUT');
    if (!outMovement || outMovement.quantityChanged !== 5 || !outMovement.reason.includes(challanNo)) {
      throw new Error('Stock OUT movement logging failed or holds invalid metadata');
    }
    console.log('✓ Confirmed: Stock OUT movements logged in inventory history.');

    // 10. Test Sales Challan - Cancellation of Confirmed Challan (Inventory Restoration)
    console.log('\n🔄 Testing Confirmed Challan Cancellation & Stock Restoration...');
    const cancelRes = await fetch(`${BASE_URL}/challans/${challanId}/cancel`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${salesToken}` }
    });
    const cancelJson: any = await cancelRes.json();
    if (cancelRes.status !== 200) {
      throw new Error(`Confirmed Challan cancellation failed! Status: ${cancelRes.status}`);
    }
    console.log('✓ Confirmed Challan cancelled successfully.');

    // Verify stock was restored to pre-confirmation levels (Wireless Mouse = 15, HDMI Cable = 2)
    const restoreProd1Res = await fetch(`${BASE_URL}/products/${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const restoreProd1Json: any = await restoreProd1Res.json();
    if (restoreProd1Json.data.currentStock !== 15) {
      throw new Error(`Stock restoration failed for Wireless Mouse! Got ${restoreProd1Json.data.currentStock}, expected 15`);
    }

    const restoreProd2Res = await fetch(`${BASE_URL}/products/${product2Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const restoreProd2Json: any = await restoreProd2Res.json();
    if (restoreProd2Json.data.currentStock !== 2) {
      throw new Error(`Stock restoration failed for HDMI Cable! Got ${restoreProd2Json.data.currentStock}, expected 2`);
    }
    console.log('✓ Confirmed: Stock levels fully restored in database.');

    // Verify stock movement logs contain the compensating IN logs
    const movementsRestoreRes = await fetch(`${BASE_URL}/inventory/movements?productId=${product1Id}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const movementsRestoreJson: any = await movementsRestoreRes.json();
    const compensationMovement = movementsRestoreJson.data.find(
      (m: any) => m.type === 'IN' && m.reason.includes(`Cancellation ${challanNo}`)
    );
    if (!compensationMovement || compensationMovement.quantityChanged !== 5) {
      throw new Error('Compensating stock IN movement logging failed or holds invalid metadata');
    }
    console.log('✓ Confirmed: Compensating stock IN movements logged in inventory history.');

    console.log('\n==================================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY!');
    console.log('==================================================\n');

  } catch (error) {
    console.error('\n❌ INTEGRATION TEST SUITE FAILED!');
    console.error(error);
    process.exit(1);
  } finally {
    if (server!) {
      server.close();
      console.log('📡 Test server closed.');
    }
    await prisma.$disconnect();
    process.exit(0);
  }
}

runTests();
