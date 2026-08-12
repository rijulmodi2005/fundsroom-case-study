export type Role = 'ADMIN' | 'SALES' | 'WAREHOUSE' | 'ACCOUNTS';
export type UserRole = Role;
export type CustomerType = 'RETAIL' | 'WHOLESALE' | 'DISTRIBUTOR';
export type CustomerStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE';
export type ChallanStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
export type MovementType = 'IN' | 'OUT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber: string | null;
  customerType: CustomerType;
  status: CustomerStatus;
  followUpDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerFollowUp {
  id: string;
  customerId: string;
  note: string;
  createdById: string;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
    role: Role;
  };
}

export interface CustomerWithFollowUps extends Customer {
  followUps: CustomerFollowUp[];
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlertQty: number;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  quantityChanged: number;
  type: MovementType;
  reason: string;
  createdById: string;
  createdAt: string;
  product: {
    name: string;
    sku: string;
  };
  createdBy: {
    name: string;
    role: Role;
  };
}

export interface SalesChallanItem {
  id: string;
  challanId: string;
  productId: string | null;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  product?: Product;
}

export interface SalesChallan {
  id: string;
  challanNumber: string;
  customerId: string;
  status: ChallanStatus;
  totalQuantity: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string;
    businessName: string;
  };
  createdBy: {
    name: string;
  };
  items?: SalesChallanItem[];
}

export interface DashboardStats {
  summary: {
    totalCustomers: number;
    activeCustomers: number;
    totalProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalStockUnits: number;
    draftChallans: number;
    confirmedChallans: number;
    todaysChallans: number;
  };
  recentChallans: SalesChallan[];
  lowStockProductsList: Product[];
  upcomingFollowUps: Customer[];
  recentStockMovements: StockMovement[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
