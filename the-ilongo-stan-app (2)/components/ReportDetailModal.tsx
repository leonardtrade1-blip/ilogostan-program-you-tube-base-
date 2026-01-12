

import React, { useState, FC } from 'react';
import { DailyReportSummary, Sale, Expense, ManagerExpenditure, SaleStatus, InventoryItemSnapshot, initialSettings, PaymentMethod } from '../types';
import { Reports } from './Reports'; 
import { PrinterIcon } from './Icons';
import { generateManagerReportBlob } from '../utils/pdfGenerator';
import { useLanguage } from '../contexts/LanguageContext';
import PdfPreviewModal from './PdfPreviewModal';

// --- Reusable UI Components for Snapshots ---

const Section: FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <section className="p-6 rounded-lg bg-brand-light-gray border border-white/10 space-y-6">
        <h2 className="text-4xl font-black text-brand-gold font-serif uppercase text-glow-gold tracking-wider border-b-2 border-brand-gold/30 pb-3 mb-6">{title}</h2>
        {children}
    </section>
);

const SubSection: FC<{ title: string; children: React.ReactNode; total?: number | string; }> = ({ title, children, total }) => (
    <div>
        <div className="flex justify-between items-baseline border-b-2 border-white/10 pb-2 mb-3">
            <h3 className="text-2xl font-semibold text-brand-cyan font-sans text-glow-cyan flex items-center">
                {title}
            </h3>
            {total != null && <p className="text-xl font-bold text-white font-mono">{typeof total === 'number' ? `$${total.toFixed(2)}` : total}</p>}
        </div>
        <div className="space-y-3">{children}</div>
    </div>
);

const SummaryRow: FC<{ label: string; value: number; valueClass?: string }> = ({ label, value, valueClass }) => (
    <div className="flex justify-between items-center text-lg p-3 bg-brand-gray rounded-md">
        <span className="font-bold text-gray-300">{label}</span>
        <span className={`font-black text-2xl font-sans ${valueClass || 'text-white'}`}>{`$${value.toFixed(2)}`}</span>
    </div>
);

const DetailRow: FC<{ label: React.ReactNode; value: React.ReactNode; valueClass?: string }> = ({ label, value, valueClass }) => (
    <div className="flex justify-between items-center text-sm py-1">
        <span className="text-gray-400">{label}</span>
        <span className={`font-semibold font-mono ${valueClass || 'text-white'}`}>{value}</span>
    </div>
);

const ExpenseListItem: FC<{ item: (Expense | ManagerExpenditure) & { sourceType: string } }> = ({ item }) => (
    <div className="flex justify-between items-center text-sm p-2 bg-brand-dark rounded-md">
        <div>
            <p className="font-semibold text-gray-300">{item.name}</p>
            <p className="text-xs text-gray-500">{item.recordedByName} ({item.sourceType})</p>
        </div>
        <p className="font-mono text-red-400">-${item.amount.toFixed(2)}</p>
    </div>
);


const ArchivedManagerReport: FC<{ report: DailyReportSummary; onExplore: () => void }> = ({ report, onExplore }) => {
    const snapshot = report.managerReportSnapshot;
    
    // Construct all expenses list for view more
    const allRoomExpenses = [
        ...report.managerExpenditures.filter(e => e.department === 'rooms' && e.source === 'yesterday').map(e => ({ ...e, sourceType: "Manager (Yesterday)" })),
        ...report.managerExpenditures.filter(e => e.department === 'rooms' && e.source === 'today').map(e => ({ ...e, sourceType: "Manager (Today)" })),
        ...report.roomExpenses.map(e => ({ ...e, sourceType: "Employee" }))
    ];
    const allKitchenExpenses = [
        ...report.managerExpenditures.filter(e => e.department === 'kitchen' && e.source === 'yesterday').map(e => ({ ...e, sourceType: "Manager (Yesterday)" })),
        ...report.managerExpenditures.filter(e => e.department === 'kitchen' && e.source === 'today').map(e => ({ ...e, sourceType: "Manager (Today)" })),
        ...report.kitchenExpenses.map(e => ({ ...e, sourceType: "Employee" }))
    ];
    
    const roomPendingDetails = report.roomSales.filter(s => s.paymentMethod === 'PENDING');
    const kitchenPendingDetails = report.kitchenSales.filter(s => s.paymentMethod === 'PENDING');
    
    // Final Profit Totals
    const roomFinalProfitTotal = snapshot.room.finalProfitCash + snapshot.room.finalProfitMobile;
    const kitchenFinalProfitTotal = snapshot.kitchen.finalProfitCash + snapshot.kitchen.finalProfitMobile;

    return (
        <div className="space-y-8">
            <Section title="Rooms Report">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SummaryRow label="Total Sale" value={snapshot.room.totalSale} />
                    <SummaryRow label="Net Expense" value={snapshot.room.netExpense} valueClass="text-red-400" />
                    <SummaryRow label="Final Profit" value={roomFinalProfitTotal} valueClass="text-green-400" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                    <SubSection title="Expenses" total={snapshot.room.netExpense}>
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {allRoomExpenses.length > 0 ? allRoomExpenses.map(exp => <ExpenseListItem key={exp.id} item={exp} />) : <p className="text-center text-sm text-gray-500 pt-4">No expenses logged.</p>}
                        </div>
                    </SubSection>
                    
                    <SubSection title="Cash" total={roomFinalProfitTotal}>
                        <DetailRow label="Cash In Hand" value={`$${snapshot.room.finalProfitCash.toFixed(2)}`} valueClass="text-brand-cyan text-glow-cyan" />
                        <DetailRow label="Mobile Money" value={`$${snapshot.room.finalProfitMobile.toFixed(2)}`} valueClass="text-purple-400" />
                    </SubSection>
                    
                    <SubSection title="Pending" total={snapshot.room.totalPending}>
                         <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {roomPendingDetails.map(p => <DetailRow key={p.id} label={p.itemName} value={`$${(p.price - (p.partialAmountPaid || 0)).toFixed(2)}`} valueClass="text-amber-400" />)}
                           {roomPendingDetails.length === 0 && <p className="text-center text-sm text-gray-500 pt-4">No pending payments.</p>}
                        </div>
                    </SubSection>
                    
                     <SubSection title="Other Info">
                        <DetailRow label="Rooms Cleaned (Checked Out)" value={`${report.roomSales.filter(s => s.status === SaleStatus.CheckedOut).length} room(s)`} />
                        <DetailRow label="Rooms Resold" value={`${report.roomSales.filter(s => s.isResale).length} room(s)`} />
                        <DetailRow label="Advanced Sales" value={`${report.roomSales.filter(s => s.isAdvancedSale).length}`} />
                    </SubSection>
                </div>
            </Section>

            <Section title="Kitchen Report">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SummaryRow label="Total Sale" value={snapshot.kitchen.totalSale} />
                    <SummaryRow label="Net Expense" value={snapshot.kitchen.netExpense} valueClass="text-red-400" />
                    <SummaryRow label="Final Profit" value={kitchenFinalProfitTotal} valueClass="text-green-400" />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                     <SubSection title="Expenses" total={snapshot.kitchen.netExpense}>
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {allKitchenExpenses.length > 0 ? allKitchenExpenses.map(exp => <ExpenseListItem key={exp.id} item={exp} />) : <p className="text-center text-sm text-gray-500 pt-4">No expenses logged.</p>}
                        </div>
                    </SubSection>
                    
                     <SubSection title="Cash" total={kitchenFinalProfitTotal}>
                        <DetailRow label="Cash In Hand" value={`$${snapshot.kitchen.finalProfitCash.toFixed(2)}`} valueClass="text-brand-cyan text-glow-cyan" />
                        <DetailRow label="Mobile Money" value={`$${snapshot.kitchen.finalProfitMobile.toFixed(2)}`} valueClass="text-purple-400" />
                    </SubSection>
                    
                    <SubSection title="Pending" total={snapshot.kitchen.totalPending}>
                         <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                           {kitchenPendingDetails.map(p => <DetailRow key={p.id} label={`${p.quantity}x ${p.itemName} (${p.customerName || 'N/A'})`} value={`$${p.price.toFixed(2)}`} valueClass="text-amber-400" />)}
                           {kitchenPendingDetails.length === 0 && <p className="text-center text-sm text-gray-500 pt-4">No pending payments.</p>}
                        </div>
                    </SubSection>
                </div>
            </Section>
            
            <div className="text-center pt-8 border-t-2 border-white/10">
                <button onClick={onExplore} className="holographic-button py-3 px-6 rounded-md font-bold">
                    Explore Full Employee Report
                </button>
            </div>
        </div>
    );
};

const ArchivedEmployeeReport: FC<{ report: DailyReportSummary; onBack: () => void }> = ({ report, onBack }) => {
    // Recreate the minimal LodgeData structure needed by the Reports component
    const pseudoLodgeData = {
        rooms: [], // Not needed for pure financial display
        inventory: report.inventorySnapshot.map(i => ({...i, stock: i.startingStock, input: i.input, output: i.output})), // Reconstruct for supply report
        roomSales: report.roomSales,
        kitchenSales: report.kitchenSales,
        roomExpenses: report.roomExpenses,
        kitchenExpenses: report.kitchenExpenses,
        bookings: report.bookings || [],
        tasks: [],
        managerNotes: '',
        managerExpenditures: report.managerExpenditures,
        historicalReports: [],
        currentBusinessDay: report.date,
        eftReceipts: [],
        eftArchives: [],
        settings: {
            ...initialSettings,
            reports: { roomFinancials: true, roomStatus: true, paymentDetails: true, kitchenFinancials: true, supplyReport: true }
        }
    };

    return (
        <div>
            <button onClick={onBack} className="holographic-button-red py-2 px-4 rounded-md mb-4">&larr; Back to Manager Report</button>
            <Reports lodgeData={pseudoLodgeData} settings={pseudoLodgeData.settings} useSolidBackground />
        </div>
    );
};


interface ReportDetailModalProps {
  report: DailyReportSummary;
  onClose: () => void;
}

const ReportDetailModal: React.FC<ReportDetailModalProps> = ({ report, onClose }) => {
  const { t, language } = useLanguage();
  const [view, setView] = useState<'manager' | 'employee'>('manager');
  const [pdfPreview, setPdfPreview] = useState<{ url: string, filename: string } | null>(null);

  const handlePrint = () => {
        const snapshot = report.managerReportSnapshot;
        const empSnapshot = report.employeeReportSnapshot;
        
        const allRoomExpenses = [
            ...report.managerExpenditures.filter(e => e.department === 'rooms' && e.source === 'yesterday').map(e => ({ ...e, sourceType: "Manager (Yesterday)" })),
            ...report.managerExpenditures.filter(e => e.department === 'rooms' && e.source === 'today').map(e => ({ ...e, sourceType: "Manager (Today)" })),
            ...report.roomExpenses.map(e => ({ ...e, sourceType: "Employee" }))
        ];
        const allKitchenExpenses = [
            ...report.managerExpenditures.filter(e => e.department === 'kitchen' && e.source === 'yesterday').map(e => ({ ...e, sourceType: "Manager (Yesterday)" })),
            ...report.managerExpenditures.filter(e => e.department === 'kitchen' && e.source === 'today').map(e => ({ ...e, sourceType: "Manager (Today)" })),
            ...report.kitchenExpenses.map(e => ({ ...e, sourceType: "Employee" }))
        ];

        // --- Reconstruct Employee Report Lists ---
        const roomMobileList = report.roomSales.reduce((acc, s) => {
            let mobileAmount = 0;
            if (s.paymentMethod === PaymentMethod.Mobile) mobileAmount += s.price - (s.partialAmountPaid || 0);
            if (s.partialPaymentMethod === PaymentMethod.Mobile) mobileAmount += (s.partialAmountPaid || 0);
            if (mobileAmount > 0.001) acc.push({ label: `${s.itemName} (${s.customerName || 'N/A'})`, amount: mobileAmount });
            return acc;
        }, [] as {label: string, amount: number}[]);

        const kitchenMobileList = report.kitchenSales.filter(s => s.paymentMethod === PaymentMethod.Mobile).map(s => ({
            label: `${s.quantity}x ${s.itemName} (${s.customerName || 'N/A'})`,
            amount: s.price
        }));

        const soldRooms = report.roomSales.filter(s => s.status === SaleStatus.Active).map(s => s.itemName);
        const resoldRooms = report.roomSales.filter(s => s.isResale).map(s => s.itemName);

        const detailedReportData = {
            submittedBy: report.submittedByName,
            dateStr: new Date(report.date + 'T00:00:00').toLocaleDateString(language === 'sw' ? 'sw-TZ' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
            dateIso: report.date,
            rooms: {
                summary: {
                    totalSales: snapshot.room.totalSale,
                    netExpenses: snapshot.room.netExpense,
                    finalProfit: snapshot.room.finalProfitCash + snapshot.room.finalProfitMobile,
                    pending: snapshot.room.totalPending
                },
                cash: {
                    cash: snapshot.room.finalProfitCash,
                    mobile: snapshot.room.finalProfitMobile
                },
                expenses: allRoomExpenses,
                pendingList: report.roomSales.filter(s => s.paymentMethod === 'PENDING'),
                other: {
                    cleaned: report.roomSales.filter(s => s.status === SaleStatus.CheckedOut).length,
                    resold: report.roomSales.filter(s => s.isResale).length,
                    advanced: report.roomSales.filter(s => s.isAdvancedSale).length
                }
            },
            kitchen: {
                summary: {
                    totalSales: snapshot.kitchen.totalSale,
                    netExpenses: snapshot.kitchen.netExpense,
                    finalProfit: snapshot.kitchen.finalProfitCash + snapshot.kitchen.finalProfitMobile,
                    pending: snapshot.kitchen.totalPending
                },
                cash: {
                    cash: snapshot.kitchen.finalProfitCash,
                    mobile: snapshot.kitchen.finalProfitMobile
                },
                expenses: allKitchenExpenses,
                pendingList: report.kitchenSales.filter(s => s.paymentMethod === 'PENDING')
            },
            // EMPLOYEE SECTION
            employee: {
                rooms: {
                    summary: {
                        sales: empSnapshot.room.totalSales,
                        expenses: empSnapshot.room.totalExpenses,
                        mobile: empSnapshot.room.totalMobile,
                        pending: empSnapshot.room.totalPending,
                        revenue: empSnapshot.room.netCashRevenue,
                        profit: empSnapshot.room.totalSales - empSnapshot.room.totalExpenses, // Net Profit
                        cash: empSnapshot.room.cashInHand
                    },
                    status: {
                        sold: soldRooms,
                        resold: resoldRooms,
                        available: [] // Leave empty for archive
                    },
                    payments: {
                        mobile: roomMobileList,
                        pending: report.roomSales.filter(s => s.paymentMethod === 'PENDING').map(p => ({label: p.itemName, amount: p.price - (p.partialAmountPaid || 0)}))
                    }
                },
                kitchen: {
                    summary: {
                        sales: empSnapshot.kitchen.totalSales,
                        expenses: empSnapshot.kitchen.totalExpenses,
                        mobile: empSnapshot.kitchen.totalMobile,
                        pending: empSnapshot.kitchen.totalPending,
                        revenue: empSnapshot.kitchen.totalSales,
                        profit: empSnapshot.kitchen.totalSales - empSnapshot.kitchen.totalExpenses,
                        cash: empSnapshot.kitchen.cashInHand
                    },
                    payments: {
                        mobile: kitchenMobileList,
                        pending: report.kitchenSales.filter(s => s.paymentMethod === 'PENDING').map(p => ({label: `${p.quantity}x ${p.itemName}`, amount: p.price}))
                    }
                },
                supply: report.inventorySnapshot.map(i => ({ name: i.name, count: i.finalStock })),
                bookings: report.bookings ? report.bookings.length : 0,
                advSales: report.roomSales.filter(s => s.isAdvancedSale).reduce((sum, s) => sum + s.price, 0)
            }
        };

        const { url, filename } = generateManagerReportBlob(detailedReportData, false, language);
        setPdfPreview({ url, filename });
  };

  return (
    <div className="fixed inset-0 bg-brand-dark z-50 overflow-y-auto">
        {/* PDF Modal */}
        <PdfPreviewModal 
            isOpen={!!pdfPreview} 
            onClose={() => {
                if (pdfPreview) URL.revokeObjectURL(pdfPreview.url);
                setPdfPreview(null);
            }} 
            pdfUrl={pdfPreview?.url || null} 
            filename={pdfPreview?.filename || 'report.pdf'} 
        />

        <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
            <header className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">
                        Archived Report: {new Date(report.date + 'T00:00:00').toLocaleDateString(language === 'sw' ? 'sw-TZ' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </h2>
                    <p className="text-gray-400">Submitted by {report.submittedByName}</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={handlePrint} className="py-2 px-6 font-bold rounded-full holographic-button-green flex items-center gap-2">
                        <PrinterIcon className="h-5 w-5" />
                        {t('print_report')}
                    </button>
                    <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button">Close</button>
                </div>
            </header>

            <main>
                {view === 'manager' ? (
                    <ArchivedManagerReport report={report} onExplore={() => setView('employee')} />
                ) : (
                    <ArchivedEmployeeReport report={report} onBack={() => setView('manager')} />
                )}
            </main>
        </div>
    </div>
  );
};

export default ReportDetailModal;
