
import React, { useState, useMemo, useEffect } from 'react';
import { LodgeData, User, AppData, ManagerExpenditure, PaymentMethod, DailyReportSummary, SaleStatus, AccountType, EmployeeReportSnapshot, ManagerReportSnapshot, InventoryItemSnapshot, EftDailyReport } from '../types';
import { defaultYesterdayBalanceConfig } from '../constants';
import LowStockAlert from './LowStockAlert';
import ConfirmationModal from './ConfirmationModal';
import ReportArchives from './ReportArchives';
import ManagerReport from './ManagerReport';
import EmployeeDashboard from './EmployeeDashboard';
import EftSection from './EftSection'; 
import { Language } from '../utils/translations';
import { useLanguage } from '../contexts/LanguageContext';

interface ManagerDashboardProps {
  appData: AppData;
  setAppData: React.Dispatch<React.SetStateAction<AppData>>;
  currentUser: User;
  allUsers: User[];
  lang: Language;
}

interface DashboardPanelProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string;
    interactive?: boolean;
    tilt?: boolean;
}

const DashboardPanel: React.FC<DashboardPanelProps> = ({ children, className = '', interactive = true, tilt = false, ...props }) => {
    let classes = `panel-glass ${className}`;
    if (interactive) classes += ' panel-interactive';
    if (tilt) classes += ' panel-3d';
    return (
        <div className={classes} {...props}>
            {children}
        </div>
    );
};

const KPICard: React.FC<{ title: string, value: string | number, subtext?: string, valueClass?: string, onBreakdownClick?: () => void }> = ({ title, value, subtext, valueClass = 'text-brand-gold text-glow-gold', onBreakdownClick }) => (
    <DashboardPanel interactive={true} tilt={true} className="p-6 rounded-lg flex flex-col justify-between">
        <div>
            <p className="text-lg font-bold text-gray-400 tracking-wider uppercase">{title}</p>
            <p className={`text-5xl font-black font-sans my-2 ${valueClass}`}>{typeof value === 'number' ? `$${value.toFixed(2)}` : value}</p>
            {subtext && <p className="text-sm text-gray-500">{subtext}</p>}
        </div>
        {onBreakdownClick && (
            <button onClick={onBreakdownClick} className="holographic-button w-full mt-4 py-3 font-bold rounded-md">View Breakdown</button>
        )}
    </DashboardPanel>
);

const BreakdownModal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; subtitle: string; children: React.ReactNode }> = ({ isOpen, onClose, title, subtitle, children }) => {
    const { t } = useLanguage();
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in-scale">
            <div className="w-full max-w-3xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[80vh]">
                <div className="flex-shrink-0">
                    <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">{title}</h2>
                    <p className="text-gray-400 mb-6">{subtitle}</p>
                </div>
                <div className="flex-grow overflow-y-auto pr-4">
                    {children}
                </div>
                <div className="mt-8 flex justify-end flex-shrink-0">
                    <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button">{t('close')}</button>
                </div>
            </div>
        </div>
    );
};

const BreakdownRow: React.FC<{ label: string, cash: number, mobile: number, isTotal?: boolean, isNegative?: boolean, isSubtle?: boolean }> = ({ label, cash, mobile, isTotal = false, isNegative = false, isSubtle = false }) => {
    const total = cash + mobile;
    const sign = isNegative ? '-' : '';
    const textClass = isTotal ? 'text-2xl font-bold text-brand-cyan text-glow-cyan' : 'text-lg';
    const labelClass = isTotal ? 'font-bold text-white text-lg' : isSubtle ? 'text-gray-500' : 'text-gray-300';
    return (
        <div className={`grid grid-cols-4 gap-4 py-3 ${isTotal ? 'border-t-2 border-brand-cyan/30 mt-2' : 'border-b border-white/10'}`}>
            <div className={`col-span-1 ${labelClass}`}>{label}</div>
            <div className={`col-span-1 text-right font-mono ${textClass}`}>{sign}${cash.toFixed(2)}</div>
            <div className={`col-span-1 text-right font-mono ${textClass}`}>{sign}${mobile.toFixed(2)}</div>
            <div className={`col-span-1 text-right font-mono ${textClass}`}>{sign}${total.toFixed(2)}</div>
        </div>
    );
};

const ManagerFinancials: React.FC<ManagerDashboardProps> = ({ appData, setAppData, currentUser, allUsers }) => {
    const { t } = useLanguage();
    const lodgeData = appData.lodgeData[currentUser.lodgeId!];
    const [activeDepartment, setActiveDepartment] = useState<'rooms' | 'kitchen'>('rooms');
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });
    const [isCumulativeModalOpen, setIsCumulativeModalOpen] = useState(false);
    const [isFinalProfitModalOpen, setIsFinalProfitModalOpen] = useState(false);
    const [expenseName, setExpenseName] = useState('');
    const [expenseAmount, setExpenseAmount] = useState('');
    const [expensePaymentMethod, setExpensePaymentMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);
    const [expenseSource, setExpenseSource] = useState<'today' | 'yesterday'>('today');
    const [expenseError, setExpenseError] = useState('');

    const yesterdayBalanceConfig = lodgeData.yesterdayBalanceConfig || defaultYesterdayBalanceConfig;
    const latestReport = useMemo(() => lodgeData.historicalReports.length > 0 ? lodgeData.historicalReports[lodgeData.historicalReports.length - 1] : null, [lodgeData.historicalReports]);

    const setLodgeData = (updateFn: (prevLodgeData: LodgeData) => LodgeData) => {
        setAppData(prevAppData => {
          const newLodgeData = updateFn(prevAppData.lodgeData[currentUser.lodgeId!]);
          return { ...prevAppData, lodgeData: { ...prevAppData.lodgeData, [currentUser.lodgeId!]: newLodgeData }};
        });
    };
    
    const yesterdayRoomBalance = useMemo(() => {
        if (yesterdayBalanceConfig.mode.rooms === 'auto' && latestReport) {
            return { cash: latestReport.roomClosingBalanceCash || 0, mobile: latestReport.roomClosingBalanceMobile || 0 };
        }
        return { cash: parseFloat(yesterdayBalanceConfig.manualBalances.rooms.cash) || 0, mobile: parseFloat(yesterdayBalanceConfig.manualBalances.rooms.mobile) || 0 };
    }, [yesterdayBalanceConfig.mode.rooms, latestReport, yesterdayBalanceConfig.manualBalances.rooms]);

    const yesterdayKitchenBalance = useMemo(() => {
        if (yesterdayBalanceConfig.mode.kitchen === 'auto' && latestReport) {
            return { cash: latestReport.kitchenClosingBalanceCash || 0, mobile: latestReport.kitchenClosingBalanceMobile || 0 };
        }
        return { cash: parseFloat(yesterdayBalanceConfig.manualBalances.kitchen.cash) || 0, mobile: parseFloat(yesterdayBalanceConfig.manualBalances.kitchen.mobile) || 0 };
    }, [yesterdayBalanceConfig.mode.kitchen, latestReport, yesterdayBalanceConfig.manualBalances.kitchen]);

    const todayRoomCollections = useMemo(() => {
        const { roomSales } = lodgeData;
        const cash = roomSales.reduce((sum, s) => {
            if (s.paymentMethod === PaymentMethod.Cash) return sum + (s.price - (s.partialAmountPaid || 0));
            if (s.partialPaymentMethod === PaymentMethod.Cash) return sum + (s.partialAmountPaid || 0);
            return sum;
        }, 0);
        const mobile = roomSales.reduce((sum, s) => {
            if (s.paymentMethod === PaymentMethod.Mobile) return sum + (s.price - (s.partialAmountPaid || 0));
            if (s.partialPaymentMethod === PaymentMethod.Mobile) return sum + (s.partialAmountPaid || 0);
            return sum;
        }, 0);
        return { cash, mobile, total: cash + mobile };
    }, [lodgeData.roomSales]);

    const todayKitchenCollections = useMemo(() => {
        const { kitchenSales } = lodgeData;
        const cash = kitchenSales.reduce((sum, s) => s.paymentMethod === PaymentMethod.Cash ? sum + s.price : sum, 0);
        const mobile = kitchenSales.reduce((sum, s) => s.paymentMethod === PaymentMethod.Mobile ? sum + s.price : sum, 0);
        return { cash, mobile, total: cash + mobile };
    }, [lodgeData.kitchenSales]);

    const todayEmployeeRoomExpenses = useMemo(() => {
        const cash = lodgeData.roomExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mobile = lodgeData.roomExpenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);
        return { cash, mobile };
    }, [lodgeData.roomExpenses]);

    const todayEmployeeKitchenExpenses = useMemo(() => {
        const cash = lodgeData.kitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mobile = lodgeData.kitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);
        return { cash, mobile };
    }, [lodgeData.kitchenExpenses]);

    const todayRoomNetProfit = useMemo(() => {
        const cash = todayRoomCollections.cash - todayEmployeeRoomExpenses.cash;
        const mobile = todayRoomCollections.mobile - todayEmployeeRoomExpenses.mobile;
        return { cash, mobile };
    }, [todayRoomCollections, todayEmployeeRoomExpenses]);

    const todayKitchenNetProfit = useMemo(() => {
        const cash = todayKitchenCollections.cash - todayEmployeeKitchenExpenses.cash;
        const mobile = todayKitchenCollections.mobile - todayEmployeeKitchenExpenses.mobile;
        return { cash, mobile };
    }, [todayKitchenCollections, todayEmployeeKitchenExpenses]);

    const roomCumulativeCash = useMemo(() => {
        const cash = yesterdayRoomBalance.cash + todayRoomNetProfit.cash;
        const mobile = yesterdayRoomBalance.mobile + todayRoomNetProfit.mobile;
        return { cash, mobile, total: cash + mobile };
    }, [yesterdayRoomBalance, todayRoomNetProfit]);

    const kitchenCumulativeCash = useMemo(() => {
        const cash = yesterdayKitchenBalance.cash + todayKitchenNetProfit.cash;
        const mobile = yesterdayKitchenBalance.mobile + todayKitchenNetProfit.mobile;
        return { cash, mobile, total: cash + mobile };
    }, [yesterdayKitchenBalance, todayKitchenNetProfit]);

    const managerRoomExpenses = useMemo(() => {
        const cash = lodgeData.managerExpenditures.filter(e => e.department === 'rooms' && e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mobile = lodgeData.managerExpenditures.filter(e => e.department === 'rooms' && e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);
        return { cash, mobile };
    }, [lodgeData.managerExpenditures]);

    const managerKitchenExpenses = useMemo(() => {
        const cash = lodgeData.managerExpenditures.filter(e => e.department === 'kitchen' && e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mobile = lodgeData.managerExpenditures.filter(e => e.department === 'kitchen' && e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);
        return { cash, mobile };
    }, [lodgeData.managerExpenditures]);

    const roomFinalProfit = useMemo(() => {
        const finalCash = roomCumulativeCash.cash - managerRoomExpenses.cash;
        const finalMobile = roomCumulativeCash.mobile - managerRoomExpenses.mobile;
        return { cash: finalCash, mobile: finalMobile, total: finalCash + finalMobile };
    }, [roomCumulativeCash, managerRoomExpenses]);

    const kitchenFinalProfit = useMemo(() => {
        const finalCash = kitchenCumulativeCash.cash - managerKitchenExpenses.cash;
        const finalMobile = kitchenCumulativeCash.mobile - managerKitchenExpenses.mobile;
        return { cash: finalCash, mobile: finalMobile, total: finalCash + finalMobile };
    }, [kitchenCumulativeCash, managerKitchenExpenses]);
    
    const managerExpendituresForDept = useMemo(() => {
        const expenses = lodgeData.managerExpenditures.filter(e => e.department === activeDepartment);
        const cash = expenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mobile = expenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);
        return { cash, mobile };
    }, [activeDepartment, lodgeData.managerExpenditures]);

    const handleFinalReportSubmission = () => {
        const todayISO = new Date().toISOString().split('T')[0];
        if (lodgeData.historicalReports.some(r => r.date === todayISO)) {
            setConfirmModal({ isOpen: true, title: t('report_already_submitted'), message: "A report for today has already been submitted.", onConfirm: () => {} });
            return;
        }
        const { roomSales, roomExpenses, kitchenSales, kitchenExpenses, managerExpenditures, inventory, bookings, eftReceipts } = lodgeData;
        const totalRoomSales = todayRoomCollections.total;
        const totalEmployeeRoomExpenses = roomExpenses.reduce((sum, e) => sum + e.amount, 0);
        const totalRoomMobile = todayRoomCollections.mobile;
        const totalRoomPending = roomSales.filter(s => s.paymentMethod === PaymentMethod.Pending).reduce((sum, s) => sum + (s.price - (s.partialAmountPaid || 0)), 0);
        const employeeRoomCashOutflows = roomExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((sum, e) => sum + e.amount, 0);
        const totalKitchenSales = todayKitchenCollections.total;
        const totalEmployeeKitchenExpenses = kitchenExpenses.reduce((sum, e) => sum + e.amount, 0);
        const totalKitchenMobile = todayKitchenCollections.mobile;
        const totalKitchenPending = kitchenSales.filter(s => s.paymentMethod === PaymentMethod.Pending).reduce((sum, s) => sum + s.price, 0);
        const employeeKitchenCashOutflows = kitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((sum, e) => sum + e.amount, 0);
        
        const employeeReportSnapshot: EmployeeReportSnapshot = {
            room: {
                totalSales: totalRoomSales, totalExpenses: totalEmployeeRoomExpenses,
                totalMobile: totalRoomMobile, totalPending: totalRoomPending, netCashRevenue: totalRoomSales, cashInHand: todayRoomCollections.cash - employeeRoomCashOutflows,
            },
            kitchen: {
                totalSales: totalKitchenSales, totalExpenses: totalEmployeeKitchenExpenses,
                totalMobile: totalKitchenMobile, totalPending: totalKitchenPending, cashInHand: todayKitchenCollections.cash - employeeKitchenCashOutflows,
            }
        };
        const roomManagerExpenses = managerExpenditures.filter(e => e.department === 'rooms');
        const kitchenManagerExpenses = managerExpenditures.filter(e => e.department === 'kitchen');
        const totalManagerRoomExpenses = roomManagerExpenses.reduce((s, e) => s + e.amount, 0);
        const totalManagerKitchenExpenses = kitchenManagerExpenses.reduce((s, e) => s + e.amount, 0);
        const managerReportSnapshot: ManagerReportSnapshot = {
            room: {
                totalSale: totalRoomSales, netExpense: totalEmployeeRoomExpenses + totalManagerRoomExpenses,
                finalProfitCash: roomFinalProfit.cash, finalProfitMobile: roomFinalProfit.mobile,
                employeeCashInHand: todayRoomCollections.cash - employeeRoomCashOutflows,
                remainingYesterdayCash: Math.max(0, yesterdayRoomBalance.cash - roomManagerExpenses.filter(e => e.source === 'yesterday' && e.paymentMethod === 'CASH').reduce((s,e)=>s+e.amount,0)),
                remainingYesterdayMobile: Math.max(0, yesterdayRoomBalance.mobile - roomManagerExpenses.filter(e => e.source === 'yesterday' && e.paymentMethod === 'MOBILE').reduce((s,e)=>s+e.amount,0)),
                totalPending: totalRoomPending, yesterdayBalance: yesterdayRoomBalance,
                totalManagerExpenses: totalManagerRoomExpenses, totalEmployeeExpenses: totalEmployeeRoomExpenses
            },
            kitchen: {
                totalSale: totalKitchenSales, netExpense: totalEmployeeKitchenExpenses + totalManagerKitchenExpenses,
                finalProfitCash: kitchenFinalProfit.cash, finalProfitMobile: kitchenFinalProfit.mobile,
                employeeCashInHand: todayKitchenCollections.cash - employeeKitchenCashOutflows,
                remainingYesterdayCash: Math.max(0, yesterdayKitchenBalance.cash - kitchenManagerExpenses.filter(e => e.source === 'yesterday' && e.paymentMethod === 'CASH').reduce((s,e)=>s+e.amount,0)),
                remainingYesterdayMobile: Math.max(0, yesterdayKitchenBalance.mobile - kitchenManagerExpenses.filter(e => e.source === 'yesterday' && e.paymentMethod === 'MOBILE').reduce((s,e)=>s+e.amount,0)),
                totalPending: totalKitchenPending, yesterdayBalance: yesterdayKitchenBalance,
                totalManagerExpenses: totalManagerKitchenExpenses, totalEmployeeExpenses: totalEmployeeKitchenExpenses
            }
        };
        const inventorySnapshot: InventoryItemSnapshot[] = inventory.map(item => ({
            id: item.id, name: item.name, price: item.price,
            startingStock: item.stock, input: item.input, output: item.output,
            finalStock: (item.stock + item.input) - item.output
        }));
        const report: DailyReportSummary = {
            id: `report-${Date.now()}`, date: todayISO,
            managerReportSnapshot, employeeReportSnapshot, inventorySnapshot,
            roomSales, kitchenSales, roomExpenses, kitchenExpenses, managerExpenditures, bookings,
            submittedById: currentUser.id, submittedByName: currentUser.displayName || currentUser.name,
            roomClosingBalanceCash: roomFinalProfit.cash, roomClosingBalanceMobile: roomFinalProfit.mobile,
            kitchenClosingBalanceCash: kitchenFinalProfit.cash, kitchenClosingBalanceMobile: kitchenFinalProfit.mobile,
        };

        // --- AUTOMATED EFT SUBMISSION LINK ---
        const eftTotal = eftReceipts.reduce((sum, r) => sum + r.price, 0);
        const eftTax = eftTotal * ((lodgeData.settings.taxRate || 18) / 100);
        const eftReport: EftDailyReport = {
            id: `eft-report-${Date.now()}`,
            date: todayISO,
            receipts: [...eftReceipts],
            totalValue: eftTotal,
            totalTax: eftTax,
            taxRateUsed: lodgeData.settings.taxRate || 18,
            submittedBy: currentUser.displayName || currentUser.name
        };

        setLodgeData(prev => ({ 
            ...prev, 
            historicalReports: [...prev.historicalReports, report], 
            // --- AUTOMATED INVENTORY FINALIZATION LINK ---
            inventory: prev.inventory.map(item => ({ ...item, stock: (item.stock + item.input) - item.output, input: 0, output: 0 })),
            // --- AUTOMATED EFT ARCHIVE LINK ---
            eftArchives: [...prev.eftArchives, eftReport],
            eftReceipts: [],
            // Standard cleanup
            roomSales: prev.roomSales.filter(s => s.status === SaleStatus.Active && s.paymentMethod === PaymentMethod.Pending), 
            kitchenSales: prev.kitchenSales.filter(s => s.status === SaleStatus.Active && s.paymentMethod === PaymentMethod.Pending),
            roomExpenses: [], kitchenExpenses: [], managerExpenditures: [], bookings: prev.bookings, managerNotes: '',
            yesterdayBalanceConfig: {
                 mode: { rooms: 'auto', kitchen: 'auto' },
                 manualBalances: { rooms: { cash: roomFinalProfit.cash.toString(), mobile: roomFinalProfit.mobile.toString() }, kitchen: { cash: kitchenFinalProfit.cash.toString(), mobile: kitchenFinalProfit.mobile.toString() } }
            }
        }));
    };

    const openSubmissionModal = () => setConfirmModal({ isOpen: true, title: t('submit_final_report'), message: t('submit_report_confirm'), onConfirm: handleFinalReportSubmission });

    const handleAddExpense = (e: React.FormEvent) => {
        e.preventDefault();
        setExpenseError('');
        const amount = parseFloat(expenseAmount);
        if(!expenseName.trim() || isNaN(amount) || amount <= 0) {
            setExpenseError(t('error_valid_quantity')); return; 
        }
        const dataForValidation = activeDepartment === 'rooms' ? { yesterdayBalance: yesterdayRoomBalance } : { yesterdayBalance: yesterdayKitchenBalance };
        if (expenseSource === 'yesterday') {
            const available = expensePaymentMethod === PaymentMethod.Cash 
                ? dataForValidation.yesterdayBalance.cash - lodgeData.managerExpenditures.filter(ex => ex.department === activeDepartment && ex.source === 'yesterday' && ex.paymentMethod === 'CASH').reduce((s,ex) => s + ex.amount, 0)
                : dataForValidation.yesterdayBalance.mobile - lodgeData.managerExpenditures.filter(ex => ex.department === activeDepartment && ex.source === 'yesterday' && ex.paymentMethod === 'MOBILE').reduce((s,ex) => s + ex.amount, 0);
            if (amount > available) {
                setExpenseError(`${t('error_amount_exceeds')} ($${available.toFixed(2)}).`); return;
            }
        }
        const newExpense: ManagerExpenditure = {
            id: `m-exp-${Date.now()}`, name: expenseName, amount, paymentMethod: expensePaymentMethod, source: expenseSource, department: activeDepartment,
            timestamp: new Date().toISOString(), recordedById: currentUser.id, recordedByName: currentUser.displayName || currentUser.name,
        };
        setLodgeData(prev => ({ ...prev, managerExpenditures: [...prev.managerExpenditures, newExpense] }));
        setExpenseName(''); setExpenseAmount('');
    };

    const isRooms = activeDepartment === 'rooms';
    const currentViewData = isRooms ? { yesterdayBalance: yesterdayRoomBalance, cumulative: roomCumulativeCash, finalProfit: roomFinalProfit, collections: todayRoomCollections } : { yesterdayBalance: yesterdayKitchenBalance, cumulative: kitchenCumulativeCash, finalProfit: kitchenFinalProfit, collections: todayKitchenCollections };
    const currentMode = yesterdayBalanceConfig.mode[activeDepartment];
    const currentManualBalance = yesterdayBalanceConfig.manualBalances[activeDepartment];

    const setMode = (newMode: 'auto' | 'manual') => {
        setLodgeData(prev => {
            const currentConfig = prev.yesterdayBalanceConfig || defaultYesterdayBalanceConfig;
            let newManualBalances = currentConfig.manualBalances;
            if (newMode === 'manual') {
                const currentAutoCash = isRooms ? (latestReport?.roomClosingBalanceCash || 0) : (latestReport?.kitchenClosingBalanceCash || 0);
                const currentAutoMobile = isRooms ? (latestReport?.roomClosingBalanceMobile || 0) : (latestReport?.kitchenClosingBalanceMobile || 0);
                if (newManualBalances[activeDepartment].cash === '0' && newManualBalances[activeDepartment].mobile === '0') {
                    newManualBalances = { ...newManualBalances, [activeDepartment]: { cash: currentAutoCash.toString(), mobile: currentAutoMobile.toString() } };
                }
            }
            return { ...prev, yesterdayBalanceConfig: { ...currentConfig, mode: { ...currentConfig.mode, [activeDepartment]: newMode }, manualBalances: newManualBalances } };
        });
    };

    const setManualValue = (field: 'cash' | 'mobile', value: string) => {
        setLodgeData(prev => {
            const currentConfig = prev.yesterdayBalanceConfig || defaultYesterdayBalanceConfig;
            return { ...prev, yesterdayBalanceConfig: { ...currentConfig, manualBalances: { ...currentConfig.manualBalances, [activeDepartment]: { ...currentConfig.manualBalances[activeDepartment], [field]: value } } } };
        });
    };

    return (
        <div className="space-y-8">
            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
            ><p>{confirmModal.message}</p></ConfirmationModal>
            <BreakdownModal isOpen={isCumulativeModalOpen} onClose={() => setIsCumulativeModalOpen(false)} title={t('breakdown_cumulative')} subtitle={`${t('department')}: ${activeDepartment === 'rooms' ? t('rooms_division') : t('kitchen_division')}`}>
                <div className="grid grid-cols-4 gap-4 pb-2 text-sm font-bold text-gray-500 border-b border-white/10"><div className="col-span-1">{t('source')}</div><div className="col-span-1 text-right">Cash</div><div className="col-span-1 text-right">Mobile</div><div className="col-span-1 text-right">{t('total')}</div></div>
                <BreakdownRow label={t('yesterdays_profit')} cash={isRooms ? yesterdayRoomBalance.cash : yesterdayKitchenBalance.cash} mobile={isRooms ? yesterdayRoomBalance.mobile : yesterdayKitchenBalance.mobile} />
                <BreakdownRow label={t('todays_collection')} cash={isRooms ? todayRoomCollections.cash : todayKitchenCollections.cash} mobile={isRooms ? todayRoomCollections.mobile : todayKitchenCollections.mobile} />
                <BreakdownRow label={t('lodge_expenses')} cash={isRooms ? todayEmployeeRoomExpenses.cash : todayEmployeeKitchenExpenses.cash} mobile={isRooms ? todayEmployeeRoomExpenses.mobile : todayEmployeeKitchenExpenses.mobile} isNegative isSubtle />
                <BreakdownRow label={t('total_cumulative')} cash={isRooms ? roomCumulativeCash.cash : kitchenCumulativeCash.cash} mobile={isRooms ? roomCumulativeCash.mobile : kitchenCumulativeCash.mobile} isTotal />
            </BreakdownModal>
            <BreakdownModal isOpen={isFinalProfitModalOpen} onClose={() => setIsFinalProfitModalOpen(false)} title={t('breakdown_profit')} subtitle={`${t('department')}: ${activeDepartment === 'rooms' ? t('rooms_division') : t('kitchen_division')}`}>
                <div className="grid grid-cols-4 gap-4 pb-2 text-sm font-bold text-gray-500 border-b border-white/10"><div className="col-span-1">{t('item')}</div><div className="col-span-1 text-right">Cash</div><div className="col-span-1 text-right">Mobile</div><div className="col-span-1 text-right">{t('total')}</div></div>
                <BreakdownRow label={t('cumulative_cash')} cash={isRooms ? roomCumulativeCash.cash : kitchenCumulativeCash.cash} mobile={isRooms ? roomCumulativeCash.mobile : kitchenCumulativeCash.mobile} />
                <BreakdownRow label={t('manager_expenditures')} cash={managerExpendituresForDept.cash} mobile={managerExpendituresForDept.mobile} isNegative />
                <BreakdownRow label={t('final_profit_balance')} cash={isRooms ? roomFinalProfit.cash : kitchenFinalProfit.cash} mobile={isRooms ? roomFinalProfit.mobile : kitchenFinalProfit.mobile} isTotal />
            </BreakdownModal>
            <DashboardPanel interactive={false} className="flex justify-center p-2 rounded-lg max-w-md mx-auto">
                <button onClick={() => setActiveDepartment('rooms')} className={`w-1/2 py-2 font-bold rounded-md transition-all ${activeDepartment === 'rooms' ? 'holographic-button' : 'text-gray-400'}`}>{t('rooms_division')}</button>
                <button onClick={() => setActiveDepartment('kitchen')} className={`w-1/2 py-2 font-bold rounded-md transition-all ${activeDepartment === 'kitchen' ? 'holographic-button' : 'text-gray-400'}`}>{t('kitchen_division')}</button>
            </DashboardPanel>
            <div key={activeDepartment} className="animate-fade-in-down space-y-8">
                 <DashboardPanel interactive={false} className="p-6 rounded-lg">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-brand-cyan text-glow-cyan">{isRooms ? t('rooms_division') : t('kitchen_division')} - {t('yesterdays_profit')}</h3>
                        <div className="flex p-1 rounded-lg bg-brand-dark/30">
                            <button onClick={() => setMode('auto')} className={`px-4 py-1 text-sm font-bold rounded ${currentMode === 'auto' ? 'bg-brand-cyan text-brand-dark' : 'text-gray-400'}`}>{t('auto')}</button>
                            <button onClick={() => setMode('manual')} className={`px-4 py-1 text-sm font-bold rounded ${currentMode === 'manual' ? 'bg-brand-cyan text-brand-dark' : 'text-gray-400'}`}>{t('manual')}</button>
                        </div>
                    </div>
                    {currentMode === 'auto' ? ( <p className="text-gray-400 text-sm">{t('auto_balance_explainer')}</p> ) : (
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-sm font-bold text-gray-400 block mb-2">{t('cash_balance')}</label><input type="number" value={currentManualBalance.cash} onChange={e => setManualValue('cash', e.target.value)} className="w-full input-glow" /></div>
                            <div><label className="text-sm font-bold text-gray-400 block mb-2">{t('mobile_balance')}</label><input type="number" value={currentManualBalance.mobile} onChange={e => setManualValue('mobile', e.target.value)} className="w-full input-glow" /></div>
                        </div>
                    )}
                </DashboardPanel>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <KPICard title={t('cumulative_cash')} value={currentViewData.cumulative.total} subtext={`Cash: $${currentViewData.cumulative.cash.toFixed(2)} | Mobile: $${currentViewData.cumulative.mobile.toFixed(2)}`} valueClass="text-brand-cyan text-glow-cyan" onBreakdownClick={() => setIsCumulativeModalOpen(true)} />
                    <KPICard title={t('final_profit')} value={currentViewData.finalProfit.total} subtext={`Cash: $${currentViewData.finalProfit.cash.toFixed(2)} | Mobile: $${currentViewData.finalProfit.mobile.toFixed(2)}`} valueClass="text-green-400" onBreakdownClick={() => setIsFinalProfitModalOpen(true)} />
                </div>
                 <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 pt-8 border-t-2 border-white/10">
                    <DashboardPanel interactive={false} className="lg:col-span-3 p-6 rounded-lg">
                        <h3 className="text-xl font-semibold text-brand-cyan text-glow-cyan mb-4">{t('manager_expenditures')} ({isRooms ? t('rooms_division') : t('kitchen_division')})</h3>
                        <form onSubmit={handleAddExpense} className="space-y-3">
                            <input type="text" value={expenseName} onChange={e => setExpenseName(e.target.value)} placeholder="Expense Name" className="input-glow w-full"/>
                            <div className="grid grid-cols-2 gap-3"><input type="number" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} placeholder="Amount" className="input-glow"/><select value={expensePaymentMethod} onChange={e => setExpensePaymentMethod(e.target.value as any)} className="input-glow"><option value={PaymentMethod.Cash}>Cash</option><option value={PaymentMethod.Mobile}>Mobile</option></select></div>
                            <div><label className="text-sm font-bold text-gray-400 block mb-2">{t('source')}</label><div className="grid grid-cols-2 gap-3"><button type="button" onClick={() => setExpenseSource('today')} className={`py-2 text-sm font-bold rounded-md liquid-crystal-button ${expenseSource === 'today' ? 'active' : ''}`}>{t('todays_collection')}</button><button type="button" onClick={() => setExpenseSource('yesterday')} disabled={(currentViewData.yesterdayBalance.cash <= 0 && currentViewData.yesterdayBalance.mobile <=0)} className={`py-2 text-sm font-bold rounded-md liquid-crystal-button disabled:opacity-50 disabled:cursor-not-allowed ${expenseSource === 'yesterday' ? 'active' : ''}`}>{t('yesterdays_profit')}</button></div></div>
                            {expenseError && <p className="text-xs text-red-400 text-center">{expenseError}</p>}
                            <button type="submit" className="w-full holographic-button py-2 rounded-md font-bold">{t('add')}</button>
                        </form>
                    </DashboardPanel>
                    <DashboardPanel interactive={true} className="lg:col-span-2 p-6 rounded-lg"><h3 className="text-xl font-semibold text-brand-cyan text-glow-cyan mb-4">{t('todays_expenditures')}</h3><div className="max-h-48 overflow-y-auto space-y-2">{lodgeData.managerExpenditures.filter(e => e.department === activeDepartment).length > 0 ? lodgeData.managerExpenditures.filter(e => e.department === activeDepartment).map(exp => (<div key={exp.id} className="flex justify-between items-center bg-brand-dark/50 p-2 rounded-md text-sm"><div><p className="font-semibold">{exp.name}</p><p className="text-xs text-gray-400">{exp.paymentMethod} from <span className="font-semibold">{exp.source === 'today' ? "Today" : "Yesterday"}</span></p></div><p className="font-mono text-red-400">${exp.amount.toFixed(2)}</p></div>)) : <p className="text-sm text-gray-500 text-center pt-8">No expenditures logged.</p>}</div></DashboardPanel>
                </div>
            </div>
            <DashboardPanel interactive={true} tilt={true} className="p-6 rounded-lg mt-8">
                <div className="flex flex-col md:flex-row justify-between items-center text-center md:text-left">
                    <div>
                        <h3 className="text-2xl font-bold text-brand-gold font-serif text-glow-gold">{t('end_of_day_actions')}</h3>
                        <p className="text-gray-400 mt-1">Submit the master report. This will automatically finalize inventory and archive all EFT receipts.</p>
                    </div>
                    <button onClick={openSubmissionModal} className="holographic-button-red font-bold py-3 px-6 rounded-md mt-4 md:mt-0 flex-shrink-0">{t('submit_final_report')}</button>
                </div>
            </DashboardPanel>
        </div>
    );
};

const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ appData, setAppData, currentUser, allUsers, lang }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'operations' | 'financials' | 'managerReport' | 'archives' | 'eft'>('operations');
  const lodgeData = appData.lodgeData[currentUser.lodgeId!];
  const setLodgeData = (updateFn: (prevLodgeData: LodgeData) => LodgeData) => {
    setAppData(prevAppData => {
        const newLodgeData = updateFn(prevAppData.lodgeData[currentUser.lodgeId!]);
        return { ...prevAppData, lodgeData: { ...prevAppData.lodgeData, [currentUser.lodgeId!]: newLodgeData }};
    });
  };
  const renderContent = () => {
    switch (activeTab) {
      case 'operations': return <EmployeeDashboard lodgeData={lodgeData} setLodgeData={setLodgeData} currentUser={currentUser} hideLowStockAlert={true} lang={lang} />;
      case 'financials': return <ManagerFinancials appData={appData} setAppData={setAppData} currentUser={currentUser} allUsers={allUsers} lang={lang} />;
      case 'managerReport': return <ManagerReport appData={appData} currentUser={currentUser} />;
      case 'archives': return <ReportArchives reports={lodgeData.historicalReports} />;
      case 'eft': return <EftSection lodgeData={lodgeData} setLodgeData={setLodgeData} currentUser={currentUser} />;
      default: return null;
    }
  };
  const getTabClass = (tabName: typeof activeTab) => {
    return `relative py-3 px-6 font-bold tracking-wider text-lg transition-all duration-300 outline-none transform hover:-translate-y-1 ${activeTab === tabName ? 'text-brand-cyan text-glow-cyan' : 'text-gray-500 hover:text-gray-200'}`;
  };
  return (
    <div className="w-full">
      <LowStockAlert lodgeData={lodgeData} />
      <div className="flex border-b-2 border-white/10 mb-4 flex-wrap">
        <button onClick={() => setActiveTab('operations')} className={getTabClass('operations')}>{t('tab_operations')}</button>
        <button onClick={() => setActiveTab('financials')} className={getTabClass('financials')}>{t('tab_financials')}</button>
        <button onClick={() => setActiveTab('managerReport')} className={getTabClass('managerReport')}>{t('tab_manager_report')}</button>
        <button onClick={() => setActiveTab('eft')} className={getTabClass('eft')}>{t('tab_eft_tax')}</button>
        <button onClick={() => setActiveTab('archives')} className={getTabClass('archives')}>{t('tab_archives')}</button>
      </div>
      <div className="p-4 rounded-lg min-h-[60vh]">{renderContent()}</div>
    </div>
  );
};

export default ManagerDashboard;
