
export enum AccountType {
  Admin = 'ADMIN',
  Manager = 'MANAGER',
  Employee = 'EMPLOYEE',
}

export interface User {
  id: string;
  name: string;
  password: string;
  type: AccountType;
  verified: boolean;
  lodgeId?: string;
  displayName?: string;
  profilePicture?: string; // Base64 Data URL
}

export enum PaymentMethod {
  Cash = 'CASH',
  Mobile = 'MOBILE',
  Pending = 'PENDING',
}

export enum SaleStatus {
  Active = 'active',
  CheckedOut = 'checked_out',
}

export interface Room {
  id: string;
  name: string;
  price: number;
}

export interface Sale {
  id: string;
  itemId: string; // Room ID or InventoryItem ID
  itemName: string;
  price: number; // Total price for kitchen sales (quantity * unit_price)
  paymentMethod: PaymentMethod;
  customerName?: string;
  saleTimestamp: string;
  checkoutTimestamp?: string;
  isResale?: boolean;
  partialAmountPaid?: number;
  partialPaymentMethod?: PaymentMethod.Cash | PaymentMethod.Mobile;
  status: SaleStatus;
  quantity?: number; // For kitchen sales
  bookingId?: string;
  recordedById: string;
  recordedByName: string;
  isAdvancedSale?: boolean;
  description?: string;
}

export interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  customerName: string;
  checkInDate: string;
  checkOutDate: string;
  bookingTimestamp: string;
  recordedById: string;
  recordedByName: string;
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  category: 'room' | 'kitchen';
  timestamp: string;
  paymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile;
  recordedById: string;
  recordedByName: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  price: number;
  stock: number;
  input: number;
  output: number;
}

// Task Management Types
export enum TaskStatus {
    Pending = 'PENDING',
    Completed = 'COMPLETED',
}

export interface Task {
    id: string;
    text: string;
    assigneeId: string;
    assigneeName: string;
    status: TaskStatus;
    createdAt: string;
    createdById: string;
    createdByName: string;
}

// Settings Types
export interface ReportVisibility {
    roomFinancials: boolean;
    roomStatus: boolean;
    paymentDetails: boolean;
    kitchenFinancials: boolean;
    supplyReport: boolean;
}
export interface Settings {
    layout: {
        mode: 'light' | 'dark';
        theme: 'theme-gold' | 'theme-silver' | 'theme-diamond' | 'theme-cyberpunk' | 'theme-starlight' | 'theme-custom' | 'theme-ai';
        customColors?: {
            gold: string;
            cyan: string;
            purple: string;
        }
    };
    background: {
        type: 'default' | 'color' | 'image';
        value: string; // URL for default/image, hex for color
    };
    reports: ReportVisibility;
    lowStockThreshold: number;
    language: 'en' | 'sw';
    taxRate: number; // Percentage for EFT calculation
    backupEmail?: string; // New field for backup email
}

export interface ManagerExpenditure {
  id: string;
  name: string;
  amount: number;
  paymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile;
  timestamp: string; // Refers to the date the expenditure was logged
  recordedById: string;
  recordedByName: string;
  source: 'today' | 'yesterday';
  department: 'rooms' | 'kitchen';
}

// New snapshot types for comprehensive archiving
export interface EmployeeReportSnapshot {
  room: {
    totalSales: number;
    totalExpenses: number;
    totalMobile: number;
    totalPending: number;
    netCashRevenue: number;
    cashInHand: number;
  };
  kitchen: {
    totalSales: number;
    totalExpenses: number;
    totalMobile: number;
    totalPending: number;
    cashInHand: number;
  };
}

export interface ManagerReportSnapshot {
  room: {
    totalSale: number;
    netExpense: number;
    finalProfitCash: number;
    finalProfitMobile: number;
    employeeCashInHand: number;
    remainingYesterdayCash: number;
    remainingYesterdayMobile: number;
    totalPending: number;
    yesterdayBalance: { cash: number, mobile: number };
    totalManagerExpenses: number;
    totalEmployeeExpenses: number;
  };
  kitchen: {
    totalSale: number;
    netExpense: number;
    finalProfitCash: number;
    finalProfitMobile: number;
    employeeCashInHand: number;
    remainingYesterdayCash: number;
    remainingYesterdayMobile: number;
    totalPending: number;
    yesterdayBalance: { cash: number, mobile: number };
    totalManagerExpenses: number;
    totalEmployeeExpenses: number;
  };
}

export interface InventoryItemSnapshot {
  id: string;
  name: string;
  price: number;
  startingStock: number;
  input: number;
  output: number;
  finalStock: number;
}

export interface DailyReportSummary {
  id: string;
  date: string; // YYYY-MM-DD
  
  managerReportSnapshot: ManagerReportSnapshot;
  employeeReportSnapshot: EmployeeReportSnapshot;
  inventorySnapshot: InventoryItemSnapshot[];

  // Raw transaction data for deep dives
  roomSales: Sale[];
  kitchenSales: Sale[];
  roomExpenses: Expense[];
  kitchenExpenses: Expense[];
  managerExpenditures: ManagerExpenditure[];
  bookings: Booking[];

  submittedByName: string;
  submittedById: string;
  
  roomClosingBalanceCash: number;
  roomClosingBalanceMobile: number;
  kitchenClosingBalanceCash: number;
  kitchenClosingBalanceMobile: number;
}

export interface YesterdayBalanceConfig {
    mode: {
        rooms: 'auto' | 'manual';
        kitchen: 'auto' | 'manual';
    };
    manualBalances: {
        rooms: { cash: string; mobile: string };
        kitchen: { cash: string; mobile: string };
    };
}

// --- EFT / TAX SECTION TYPES ---
export interface EftReceipt {
    id: string;
    roomName: string;
    price: number;
    timestamp: string;
    recordedBy: string;
    isCustomPrice: boolean;
}

export interface EftDailyReport {
    id: string;
    date: string; // YYYY-MM-DD
    receipts: EftReceipt[];
    totalValue: number;
    totalTax: number;
    taxRateUsed: number;
    submittedBy: string;
}

// Sync Log for Robust Auto Backup
export interface SyncLog {
    lastBackupTimestamp: string;
    syncedReportIds: string[]; // List of report IDs that have been successfully exported
}

// Represents the data for a SINGLE lodge
export interface LodgeData {
  rooms: Room[];
  roomSales: Sale[];
  roomExpenses: Expense[];
  kitchenSales: Sale[];
  kitchenExpenses: Expense[];
  inventory: InventoryItem[];
  bookings: Booking[];
  tasks: Task[];
  settings: Settings;
  managerNotes: string;
  managerExpenditures: ManagerExpenditure[];
  historicalReports: DailyReportSummary[];
  currentBusinessDay: string; // YYYY-MM-DD
  yesterdayBalanceConfig?: YesterdayBalanceConfig;
  
  // EFT Data
  eftReceipts: EftReceipt[]; // Active/Today's receipts
  eftArchives: EftDailyReport[]; // Historical EFT reports
  
  // Sync Data
  syncLog?: SyncLog;
}

// Represents a lodge entity
export interface Lodge {
    id: string;
    name: string;
}

// Represents the entire application's data, containing multiple lodges
export interface AppData {
  lodges: Lodge[];
  lodgeData: Record<string, LodgeData>; // Keyed by lodge.id
}


export const initialSettings: Settings = {
    layout: {
        mode: 'dark',
        theme: 'theme-gold'
    },
    background: {
        type: 'default',
        value: 'https://images.unsplash.com/photo-1507646227500-4d389b0012be?q=80&w=2070&auto=format&fit=crop'
    },
    reports: {
        roomFinancials: true,
        roomStatus: true,
        paymentDetails: true,
        kitchenFinancials: true,
        supplyReport: true,
    },
    lowStockThreshold: 10,
    language: 'en',
    taxRate: 18, // Default tax rate
    backupEmail: '',
};
