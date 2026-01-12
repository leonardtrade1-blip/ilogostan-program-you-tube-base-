
import React, { useState, useMemo, FC } from 'react';
import { AppData, User, PaymentMethod, SaleStatus, Sale, Expense, ManagerExpenditure } from '../types';
import { Reports } from './Reports';
import ManagerDetailModal, { Column } from './ManagerDetailModal';
import OtherInfoDetailsModal from './OtherInfoDetailsModal';
import { defaultYesterdayBalanceConfig } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';
import { PrinterIcon } from './Icons';
import { generateManagerReportBlob } from '../utils/pdfGenerator';
import PdfPreviewModal from './PdfPreviewModal';

// --- Re-usable UI Components ---

const Section: FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <section className="p-6 rounded-lg panel-glass space-y-6">
        <h2 className="text-4xl font-black text-brand-gold font-serif uppercase text-glow-gold tracking-wider border-b-2 border-brand-gold/30 pb-3 mb-6">{title}</h2>
        {children}
    </section>
);

const SubSection: FC<{ title: string; children: React.ReactNode; total?: number | string; onMoreClick?: () => void }> = ({ title, children, total, onMoreClick }) => {
    const { t } = useLanguage();
    return (
        <div>
            <div className="flex justify-between items-baseline border-b-2 border-white/10 pb-2 mb-3">
                <h3 className="text-2xl font-semibold text-brand-cyan font-sans text-glow-cyan flex items-center">
                    {title}
                    {onMoreClick && <button onClick={onMoreClick} className="ml-3 text-xs text-brand-cyan hover:underline">({t('view_more')})</button>}
                </h3>
                {total != null && <p className="text-xl font-bold text-white font-mono">{typeof total === 'number' ? `$${total.toFixed(2)}` : total}</p>}
            </div>
            <div className="space-y-3">{children}</div>
        </div>
    );
};

const SummaryCard: FC<{ label: string; value: number; valueClass?: string }> = ({ label, value, valueClass }) => (
    <div className="p-4 rounded-lg panel-inset-glass text-center">
        <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">{label}</p>
        <p className={`text-4xl font-black font-sans mt-2 ${valueClass || 'text-white'}`}>{`$${value.toFixed(2)}`}</p>
    </div>
);

const DetailRow: FC<{ label: React.ReactNode; value: React.ReactNode; valueClass?: string }> = ({ label, value, valueClass }) => (
    <div className="flex justify-between items-center text-sm py-1">
        <span className="text-gray-400">{label}</span>
        <span className={`font-semibold font-mono ${valueClass || 'text-white'}`}>{value}</span>
    </div>
);

const ExpenseListItem: FC<{ item: (Expense | ManagerExpenditure) & { sourceType: string } }> = ({ item }) => (
    <div className="flex justify-between items-center text-sm p-2 bg-brand-dark/40 rounded-md">
        <div>
            <p className="font-semibold text-gray-300">{item.name}</p>
            <p className="text-xs text-gray-500">{item.recordedByName} ({item.sourceType})</p>
        </div>
        <p className="font-mono text-red-400">-${item.amount.toFixed(2)}</p>
    </div>
);

// --- Main Component ---

interface ManagerReportProps {
    appData: AppData;
    currentUser: User;
}

const ManagerReport: React.FC<ManagerReportProps> = ({ appData, currentUser }) => {
    const { t, language } = useLanguage();
    const [showEmployeeReport, setShowEmployeeReport] = useState(false);
    const [modalState, setModalState] = useState({ type: '', isOpen: false });
    const [isOtherInfoModalOpen, setIsOtherInfoModalOpen] = useState(false);
    
    // PDF State
    const [pdfPreview, setPdfPreview] = useState<{ url: string, filename: string } | null>(null);

    const lodgeData = appData.lodgeData[currentUser.lodgeId!];
    const yesterdayBalanceConfig = lodgeData.yesterdayBalanceConfig || defaultYesterdayBalanceConfig;

    const calculations = useMemo(() => {
        const { rooms, roomSales, roomExpenses, kitchenSales, kitchenExpenses, managerExpenditures, historicalReports } = lodgeData;
        const latestReport = historicalReports.length > 0 ? historicalReports[historicalReports.length - 1] : null;

        // --- 1. ROOMS CALCULATIONS ---
        
        // A. Total Sale (Employee Report)
        const totalRoomSale = roomSales.reduce((sum, s) => sum + s.price, 0);

        // B. Expenses
        const employeeRoomExpenses = roomExpenses; // All employee expenses
        const managerRoomExpenses = managerExpenditures.filter(e => e.department === 'rooms');
        
        const totalEmployeeRoomExpenses = employeeRoomExpenses.reduce((s, e) => s + e.amount, 0);
        const totalManagerRoomExpenses = managerRoomExpenses.reduce((s, e) => s + e.amount, 0);
        
        // Net Expense: Total Employee Expense + Total Manager Expense
        const netRoomExpense = totalEmployeeRoomExpenses + totalManagerRoomExpenses;

        const allRoomExpenses = [
            ...managerRoomExpenses.filter(e => e.source === 'yesterday').map(e => ({ ...e, sourceType: "Manager (Yesterday)" })),
            ...managerRoomExpenses.filter(e => e.source === 'today').map(e => ({ ...e, sourceType: "Manager (Today)" })),
            ...employeeRoomExpenses.map(e => ({ ...e, sourceType: "Employee" }))
        ];

        // C. Final Profit Calculation (Matches ManagerFinancials logic)
        // 1. Determine Start Balance (Yesterday)
        let yesterdayRoomBalance = { cash: 0, mobile: 0 };
        if (yesterdayBalanceConfig.mode.rooms === 'auto' && latestReport) {
            yesterdayRoomBalance = { cash: latestReport.roomClosingBalanceCash || 0, mobile: latestReport.roomClosingBalanceMobile || 0 };
        } else {
            yesterdayRoomBalance = { cash: parseFloat(yesterdayBalanceConfig.manualBalances.rooms.cash) || 0, mobile: parseFloat(yesterdayBalanceConfig.manualBalances.rooms.mobile) || 0 };
        }

        // 2. Today's Collections
        const roomCashCollections = roomSales.reduce((sum, s) => {
            if (s.paymentMethod === PaymentMethod.Cash) return sum + (s.price - (s.partialAmountPaid || 0));
            if (s.partialPaymentMethod === PaymentMethod.Cash) return sum + (s.partialAmountPaid || 0);
            return sum;
        }, 0);
        const roomMobileCollections = roomSales.reduce((sum, s) => {
            if (s.paymentMethod === PaymentMethod.Mobile) return sum + (s.price - (s.partialAmountPaid || 0));
            if (s.partialPaymentMethod === PaymentMethod.Mobile) return sum + (s.partialAmountPaid || 0);
            return sum;
        }, 0);

        // 3. Employee Expenses by type
        const empRoomExpCash = employeeRoomExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const empRoomExpMobile = employeeRoomExpenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);

        // 4. Manager Expenses by type
        const mgrRoomExpCash = managerRoomExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mgrRoomExpMobile = managerRoomExpenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);

        // 5. Calculate Final Profit Components
        const finalRoomProfitCash = (yesterdayRoomBalance.cash + roomCashCollections) - (empRoomExpCash + mgrRoomExpCash);
        const finalRoomProfitMobile = (yesterdayRoomBalance.mobile + roomMobileCollections) - (empRoomExpMobile + mgrRoomExpMobile);
        const finalRoomProfitTotal = finalRoomProfitCash + finalRoomProfitMobile;

        // D. Pending
        const roomPendingDetails = roomSales.filter(s => s.paymentMethod === PaymentMethod.Pending);
        const totalRoomPending = roomPendingDetails.reduce((s, i) => s + (i.price - (i.partialAmountPaid || 0)), 0);

        // E. Other Info
        const roomsCleaned = roomSales.filter(s => s.status === SaleStatus.CheckedOut);
        const roomsResold = roomSales.filter(s => s.isResale);
        const advancedSales = roomSales.filter(s => s.isAdvancedSale);

        // F. NOT SOLD Logic
        // Room not sold if:
        // 1. It has NO sales today.
        // 2. OR it was sold, but the LATEST sale is CheckedOut (leaving it unoccupied).
        const notSoldRooms = rooms.map(room => {
            const roomSalesToday = roomSales.filter(s => s.itemId === room.id);
            
            if (roomSalesToday.length === 0) {
                return { name: room.name, status: 'Not Sold' };
            }

            // Find the most recent sale based on timestamp
            const latestSale = roomSalesToday.sort((a, b) => new Date(b.saleTimestamp).getTime() - new Date(a.saleTimestamp).getTime())[0];
            
            if (latestSale.status === SaleStatus.CheckedOut) {
                return { name: room.name, status: 'Not Sold (not sold after check out)' };
            }

            return null; // Room is currently sold/occupied
        }).filter(Boolean) as { name: string, status: string }[];


        // --- 2. KITCHEN CALCULATIONS ---

        // A. Total Sale
        const totalKitchenSale = kitchenSales.reduce((s, i) => s + i.price, 0);

        // B. Expenses
        const employeeKitchenExpenses = kitchenExpenses;
        const managerKitchenExpenses = managerExpenditures.filter(e => e.department === 'kitchen');

        const totalEmployeeKitchenExpenses = employeeKitchenExpenses.reduce((s, e) => s + e.amount, 0);
        const totalManagerKitchenExpenses = managerKitchenExpenses.reduce((s, e) => s + e.amount, 0);
        const netKitchenExpense = totalEmployeeKitchenExpenses + totalManagerKitchenExpenses;

        const allKitchenExpenses = [
            ...managerKitchenExpenses.filter(e => e.source === 'yesterday').map(e => ({ ...e, sourceType: "Manager (Yesterday)" })),
            ...managerKitchenExpenses.filter(e => e.source === 'today').map(e => ({ ...e, sourceType: "Manager (Today)" })),
            ...employeeKitchenExpenses.map(e => ({ ...e, sourceType: "Employee" }))
        ];

        // C. Final Profit Calculation
        let yesterdayKitchenBalance = { cash: 0, mobile: 0 };
        if (yesterdayBalanceConfig.mode.kitchen === 'auto' && latestReport) {
            yesterdayKitchenBalance = { cash: latestReport.kitchenClosingBalanceCash || 0, mobile: latestReport.kitchenClosingBalanceMobile || 0 };
        } else {
            yesterdayKitchenBalance = { cash: parseFloat(yesterdayBalanceConfig.manualBalances.kitchen.cash) || 0, mobile: parseFloat(yesterdayBalanceConfig.manualBalances.kitchen.mobile) || 0 };
        }

        const kitchenCashCollections = kitchenSales.reduce((s, i) => i.paymentMethod === PaymentMethod.Cash ? s + i.price : s, 0);
        const kitchenMobileCollections = kitchenSales.reduce((s, i) => i.paymentMethod === PaymentMethod.Mobile ? s + i.price : s, 0);

        const empKitchenExpCash = employeeKitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const empKitchenExpMobile = employeeKitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);

        const mgrKitchenExpCash = managerKitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Cash).reduce((s, e) => s + e.amount, 0);
        const mgrKitchenExpMobile = managerKitchenExpenses.filter(e => e.paymentMethod === PaymentMethod.Mobile).reduce((s, e) => s + e.amount, 0);

        const finalKitchenProfitCash = (yesterdayKitchenBalance.cash + kitchenCashCollections) - (empKitchenExpCash + mgrKitchenExpCash);
        const finalKitchenProfitMobile = (yesterdayKitchenBalance.mobile + kitchenMobileCollections) - (empKitchenExpMobile + mgrKitchenExpMobile);
        const finalKitchenProfitTotal = finalKitchenProfitCash + finalKitchenProfitMobile;

        // D. Pending
        const kitchenPendingDetails = kitchenSales.filter(s => s.paymentMethod === PaymentMethod.Pending);
        const totalKitchenPending = kitchenPendingDetails.reduce((s, i) => s + i.price, 0);


        return {
            // Room Data
            totalRoomSale,
            netRoomExpense,
            finalRoomProfitTotal,
            finalRoomProfitCash,
            finalRoomProfitMobile,
            allRoomExpenses,
            totalRoomPending,
            roomPendingDetails,
            roomsCleaned,
            roomsResold,
            advancedSales,
            notSoldRooms,
            // Kitchen Data
            totalKitchenSale,
            netKitchenExpense,
            finalKitchenProfitTotal,
            finalKitchenProfitCash,
            finalKitchenProfitMobile,
            allKitchenExpenses,
            totalKitchenPending,
            kitchenPendingDetails,
            // Raw for Employee
            totalEmployeeRoomExpenses,
            totalEmployeeKitchenExpenses,
            roomCashCollections,
            empRoomExpCash,
            kitchenCashCollections,
            empKitchenExpCash
        };
    }, [lodgeData, yesterdayBalanceConfig]);
    
    const handlePrint = () => {
        const { roomSales, kitchenSales } = lodgeData;

        // --- Calculate Employee Report Data ---
        // Room Mobile List
        const roomMobileList = roomSales.reduce((acc, s) => {
            let mobileAmount = 0;
            if (s.paymentMethod === PaymentMethod.Mobile) mobileAmount += s.price - (s.partialAmountPaid || 0);
            if (s.partialPaymentMethod === PaymentMethod.Mobile) mobileAmount += (s.partialAmountPaid || 0);
            if (mobileAmount > 0.001) acc.push({ label: `${s.itemName} (${s.customerName || 'N/A'})`, amount: mobileAmount });
            return acc;
        }, [] as {label: string, amount: number}[]);
        const totalRoomMobile = roomMobileList.reduce((s, i) => s + i.amount, 0);

        // Kitchen Mobile List
        const kitchenMobileList = kitchenSales.filter(s => s.paymentMethod === PaymentMethod.Mobile).map(s => ({
            label: `${s.quantity}x ${s.itemName} (${s.customerName || 'N/A'})`,
            amount: s.price
        }));
        const totalKitchenMobile = kitchenMobileList.reduce((s, i) => s + i.amount, 0);

        // Employee Totals (Net Profit = Sales - Emp Expenses)
        const roomNetProfit = calculations.totalRoomSale - calculations.totalEmployeeRoomExpenses;
        const kitchenNetProfit = calculations.totalKitchenSale - calculations.totalEmployeeKitchenExpenses;
        
        // Cash In Hand (Employee View: Collection - Expenses)
        const roomCashInHand = calculations.roomCashCollections - calculations.empRoomExpCash;
        const kitchenCashInHand = calculations.kitchenCashCollections - calculations.empKitchenExpCash;

        // Room Status Lists
        const soldRooms = roomSales.filter(s => s.status === SaleStatus.Active).map(s => s.itemName);
        const resoldRooms = roomSales.filter(s => s.isResale).map(s => s.itemName);
        const allRoomNames = lodgeData.rooms.map(r => r.name);
        const soldRoomIds = new Set(roomSales.map(s => s.itemId));
        const availableRooms = allRoomNames.filter(name => !roomSales.some(s => s.itemName === name)); // simplified check

        const detailedReportData = {
            submittedBy: currentUser.displayName || currentUser.name,
            dateStr: new Date().toLocaleDateString(language === 'sw' ? 'sw-TZ' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
            dateIso: new Date().toISOString().split('T')[0],
            rooms: {
                summary: {
                    totalSales: calculations.totalRoomSale,
                    netExpenses: calculations.netRoomExpense,
                    finalProfit: calculations.finalRoomProfitTotal,
                    pending: calculations.totalRoomPending
                },
                cash: {
                    cash: calculations.finalRoomProfitCash,
                    mobile: calculations.finalRoomProfitMobile
                },
                expenses: calculations.allRoomExpenses,
                pendingList: calculations.roomPendingDetails,
                other: {
                    cleaned: calculations.roomsCleaned.length,
                    resold: calculations.roomsResold.length,
                    advanced: calculations.advancedSales.length
                }
            },
            kitchen: {
                summary: {
                    totalSales: calculations.totalKitchenSale,
                    netExpenses: calculations.netKitchenExpense,
                    finalProfit: calculations.finalKitchenProfitTotal,
                    pending: calculations.totalKitchenPending
                },
                cash: {
                    cash: calculations.finalKitchenProfitCash,
                    mobile: calculations.finalKitchenProfitMobile
                },
                expenses: calculations.allKitchenExpenses,
                pendingList: calculations.kitchenPendingDetails
            },
            // EMPLOYEE DATA ATTACHMENT
            employee: {
                rooms: {
                    summary: {
                        sales: calculations.totalRoomSale,
                        expenses: calculations.totalEmployeeRoomExpenses,
                        mobile: totalRoomMobile,
                        pending: calculations.totalRoomPending,
                        revenue: calculations.totalRoomSale,
                        profit: roomNetProfit,
                        cash: roomCashInHand
                    },
                    status: {
                        sold: soldRooms,
                        resold: resoldRooms,
                        available: availableRooms
                    },
                    payments: {
                        mobile: roomMobileList,
                        pending: calculations.roomPendingDetails.map(p => ({label: p.itemName, amount: p.price - (p.partialAmountPaid || 0)}))
                    }
                },
                kitchen: {
                    summary: {
                        sales: calculations.totalKitchenSale,
                        expenses: calculations.totalEmployeeKitchenExpenses,
                        mobile: totalKitchenMobile,
                        pending: calculations.totalKitchenPending,
                        revenue: calculations.totalKitchenSale,
                        profit: kitchenNetProfit,
                        cash: kitchenCashInHand
                    },
                    payments: {
                        mobile: kitchenMobileList,
                        pending: calculations.kitchenPendingDetails.map(p => ({label: `${p.quantity}x ${p.itemName}`, amount: p.price}))
                    }
                },
                supply: lodgeData.inventory.map(i => ({ name: i.name, count: (i.stock + i.input) - i.output })),
                bookings: lodgeData.bookings.length,
                advSales: calculations.advancedSales.reduce((s,i)=>s+i.price,0)
            }
        };

        const { url, filename } = generateManagerReportBlob(detailedReportData, true, language);
        setPdfPreview({ url, filename });
    };

    // --- Modal Columns ---
    const expenseColumns: Column<(Expense | ManagerExpenditure) & { sourceType: string }>[] = [
        { header: 'Date', accessor: item => new Date(item.timestamp).toLocaleTimeString() },
        { header: 'Name', accessor: item => item.name },
        { header: 'Type', accessor: item => item.sourceType },
        { header: 'Recorded By', accessor: item => item.recordedByName },
        { header: 'Amount', accessor: item => `-$${item.amount.toFixed(2)}`, className: 'text-right font-mono text-red-400' },
    ];
    
    if (showEmployeeReport) {
        return (
            <div>
                <button onClick={() => setShowEmployeeReport(false)} className="holographic-button-red py-2 px-4 rounded-md mb-4">&larr; {t('back')} to Manager View</button>
                <Reports lodgeData={lodgeData} settings={lodgeData.settings} />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* PDF Preview Modal */}
            <PdfPreviewModal 
                isOpen={!!pdfPreview} 
                onClose={() => {
                    if (pdfPreview) URL.revokeObjectURL(pdfPreview.url);
                    setPdfPreview(null);
                }} 
                pdfUrl={pdfPreview?.url || null} 
                filename={pdfPreview?.filename || 'report.pdf'} 
            />

            <ManagerDetailModal isOpen={modalState.isOpen && modalState.type === 'roomExpenses'} onClose={() => setModalState({ type: '', isOpen: false })} title="All Room Expenses" data={calculations.allRoomExpenses} columns={expenseColumns} />
            <ManagerDetailModal isOpen={modalState.isOpen && modalState.type === 'kitchenExpenses'} onClose={() => setModalState({ type: '', isOpen: false })} title="All Kitchen Expenses" data={calculations.allKitchenExpenses} columns={expenseColumns} />
            <OtherInfoDetailsModal
                isOpen={isOtherInfoModalOpen}
                onClose={() => setIsOtherInfoModalOpen(false)}
                checkedOutSales={calculations.roomsCleaned}
                resoldSales={calculations.roomsResold}
                advancedSales={calculations.advancedSales}
                notSoldRooms={calculations.notSoldRooms}
            />

            {/* Room Section */}
            <Section title={t('rooms_report')}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SummaryCard label={t('total_room_sales')} value={calculations.totalRoomSale} valueClass="text-brand-gold text-glow-gold" />
                    <SummaryCard label={t('net_expense')} value={calculations.netRoomExpense} valueClass="text-red-400" />
                    <SummaryCard label={t('final_profit')} value={calculations.finalRoomProfitTotal} valueClass="text-green-400" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                    <SubSection title={t('sales_expenses')} total={calculations.netRoomExpense} onMoreClick={() => setModalState({ type: 'roomExpenses', isOpen: true })}>
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {calculations.allRoomExpenses.slice(0, 5).map(exp => <ExpenseListItem key={exp.id} item={exp} />)}
                           {calculations.allRoomExpenses.length > 5 && <p className="text-center text-xs text-gray-500">...and {calculations.allRoomExpenses.length - 5} more</p>}
                           {calculations.allRoomExpenses.length === 0 && <p className="text-center text-sm text-gray-500 pt-4">No expenses logged.</p>}
                        </div>
                    </SubSection>
                    
                    <SubSection title="Cash" total={calculations.finalRoomProfitTotal}>
                        <div className="space-y-3 pt-2">
                            <DetailRow label={t('cash_in_hand')} value={`$${calculations.finalRoomProfitCash.toFixed(2)}`} valueClass="text-brand-cyan text-glow-cyan" />
                            <DetailRow label={t('mobile_money')} value={`$${calculations.finalRoomProfitMobile.toFixed(2)}`} valueClass="text-purple-400" />
                        </div>
                    </SubSection>

                    <SubSection title={t('pending')} total={calculations.totalRoomPending}>
                         <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {calculations.roomPendingDetails.map(p => <DetailRow key={p.id} label={p.itemName} value={`$${(p.price - (p.partialAmountPaid || 0)).toFixed(2)}`} valueClass="text-amber-400" />)}
                           {calculations.roomPendingDetails.length === 0 && <p className="text-center text-sm text-gray-500 pt-4">No pending payments.</p>}
                        </div>
                    </SubSection>
                    
                     <SubSection title={t('other_info')} onMoreClick={() => setIsOtherInfoModalOpen(true)}>
                        <DetailRow label={t('rooms_cleaned')} value={`${calculations.roomsCleaned.length} room(s)`} />
                        <DetailRow label={t('resold_rooms')} value={`${calculations.roomsResold.length} room(s)`} />
                        <DetailRow label={t('advanced_sales')} value={`${calculations.advancedSales.length}`} />
                    </SubSection>
                </div>
            </Section>

            {/* Kitchen Section */}
            <Section title={t('kitchen_report')}>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SummaryCard label={t('total_room_sales')} value={calculations.totalKitchenSale} valueClass="text-brand-gold text-glow-gold" />
                    <SummaryCard label={t('net_expense')} value={calculations.netKitchenExpense} valueClass="text-red-400" />
                    <SummaryCard label={t('final_profit')} value={calculations.finalKitchenProfitTotal} valueClass="text-green-400" />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                     <SubSection title={t('sales_expenses')} total={calculations.netKitchenExpense} onMoreClick={() => setModalState({ type: 'kitchenExpenses', isOpen: true })}>
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {calculations.allKitchenExpenses.slice(0, 5).map(exp => <ExpenseListItem key={exp.id} item={exp} />)}
                           {calculations.allKitchenExpenses.length > 5 && <p className="text-center text-xs text-gray-500">...and {calculations.allKitchenExpenses.length - 5} more</p>}
                           {calculations.allKitchenExpenses.length === 0 && <p className="text-center text-sm text-gray-500 pt-4">No expenses logged.</p>}
                        </div>
                    </SubSection>
                    
                     <SubSection title="Cash" total={calculations.finalKitchenProfitTotal}>
                        <div className="space-y-3 pt-2">
                            <DetailRow label={t('cash_in_hand')} value={`$${calculations.finalKitchenProfitCash.toFixed(2)}`} valueClass="text-brand-cyan text-glow-cyan" />
                            <DetailRow label={t('mobile_money')} value={`$${calculations.finalKitchenProfitMobile.toFixed(2)}`} valueClass="text-purple-400" />
                        </div>
                    </SubSection>

                    <SubSection title={t('pending')} total={calculations.totalKitchenPending}>
                         <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {calculations.kitchenPendingDetails.map(p => <DetailRow key={p.id} label={`${p.quantity}x ${p.itemName} (${p.customerName || 'N/A'})`} value={`$${p.price.toFixed(2)}`} valueClass="text-amber-400" />)}
                           {calculations.kitchenPendingDetails.length === 0 && <p className="text-center text-sm text-gray-500 pt-4">No pending payments.</p>}
                        </div>
                    </SubSection>
                </div>
            </Section>

            <div className="flex justify-center space-x-4 pt-4">
                <button
                    onClick={handlePrint}
                    className="holographic-button-green py-3 px-6 rounded-md font-bold flex items-center gap-2"
                >
                    <PrinterIcon className="h-5 w-5" />
                    {t('print_report')}
                </button>
                <button
                    onClick={() => setShowEmployeeReport(true)}
                    className="holographic-button py-3 px-6 rounded-md font-bold"
                >
                    Explore Full Employee Report
                </button>
            </div>
        </div>
    );
};

export default ManagerReport;
