
import { AppData, Room, InventoryItem, LodgeData, initialSettings } from './types';

const today = new Date().toISOString().split('T')[0];

export const defaultYesterdayBalanceConfig = {
    mode: { rooms: 'auto' as const, kitchen: 'auto' as const },
    manualBalances: {
        rooms: { cash: '0', mobile: '0' },
        kitchen: { cash: '0', mobile: '0' }
    }
};

// Data for Lodge 1
const LODGE_1_ROOMS: Room[] = [
  { id: 'l1r1', name: 'Mountain VIP', price: 200 },
  { id: 'l1r2', name: 'Forest View', price: 120 },
  { id: 'l1r3', name: 'Trailhead Basic', price: 80 },
];
const LODGE_1_INVENTORY: InventoryItem[] = [
  { id: 'l1i1', name: 'Energy Bar', price: 3, stock: 50, input: 0, output: 0 },
  { id: 'l1i2', name: 'Craft Beer', price: 8, stock: 40, input: 0, output: 0 },
  { id: 'l1i3', name: 'Hot Chocolate', price: 4, stock: 100, input: 0, output: 0 },
];
const lodge1Data: LodgeData = {
    rooms: LODGE_1_ROOMS,
    inventory: LODGE_1_INVENTORY,
    roomSales: [], roomExpenses: [], kitchenSales: [], kitchenExpenses: [], bookings: [], tasks: [],
    settings: initialSettings,
    managerNotes: '',
    managerExpenditures: [],
    historicalReports: [],
    currentBusinessDay: today,
    yesterdayBalanceConfig: defaultYesterdayBalanceConfig,
    eftReceipts: [],
    eftArchives: [],
};

// Data for Lodge 2
const LODGE_2_ROOMS: Room[] = [
  { id: 'l2r1', name: 'Ocean Suite', price: 250 },
  { id: 'l2r2', name: 'Sea Breeze Double', price: 180 },
  { id: 'l2r3', 'name': 'Dunes Standard', price: 130 },
];
const LODGE_2_INVENTORY: InventoryItem[] = [
  { id: 'l2i1', name: 'Coconut Water', price: 4, stock: 80, input: 0, output: 0 },
  { id: 'l2i2', name: 'Fish Tacos', price: 15, stock: 30, input: 0, output: 0 },
  { id: 'l2i3', name: 'Imported Wine', price: 12, stock: 25, input: 0, output: 0 },
];
const lodge2Data: LodgeData = {
    rooms: LODGE_2_ROOMS,
    inventory: LODGE_2_INVENTORY,
    roomSales: [], roomExpenses: [], kitchenSales: [], kitchenExpenses: [], bookings: [], tasks: [],
    settings: initialSettings,
    managerNotes: '',
    managerExpenditures: [],
    historicalReports: [],
    currentBusinessDay: today,
    yesterdayBalanceConfig: defaultYesterdayBalanceConfig,
    eftReceipts: [],
    eftArchives: [],
};


export const initialData: AppData = {
  lodges: [
    { id: 'lodge1', name: 'Serenity Peaks Lodge' },
    { id: 'lodge2', name: 'Ocean\'s Breath Inn' },
  ],
  lodgeData: {
    'lodge1': lodge1Data,
    'lodge2': lodge2Data,
  }
};
