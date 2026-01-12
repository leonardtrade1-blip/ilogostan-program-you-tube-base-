
import React, { useMemo, useState } from 'react';
import { LodgeData, DailyReportSummary, AccountType, User, InventoryItemSnapshot, ManagerReportSnapshot, EmployeeReportSnapshot, SaleStatus, PaymentMethod } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { AlertTriangleIcon, KeyIcon, TrendingUpIcon, CheckIcon } from './Icons';
import AnimatedListItem from './shared/AnimatedListItem';

interface ChronologicalSyncProps {
    lodgeData: LodgeData;
    onAdvance: (report: DailyReportSummary) => void;
    onManualEntry: (date: string) => void;
    currentUser: User;
}

/**
 * Enhanced Chronological Analysis Engine
 * Only activates AFTER the first report is submitted following installation.
 * Scans archives to identify gaps and compares logical system time with device real-time.
 */
export const useChronologicalAnalysis = (lodgeData: LodgeData) => {
    return useMemo(() => {
        const logicalDayStr = lodgeData.currentBusinessDay;
        const archives = lodgeData.historicalReports;
        const todayStr = new Date().toISOString().split('T')[0];
        
        // INTEGRITY ACTIVATION LOGIC:
        // The system only starts tracking integrity once at least one report exists.
        // If no reports exist, we force the logical pointer to match today to keep it fresh.
        if (!archives || archives.length === 0) {
            return {
                isOutdated: false,
                missedDates: [],
                diffDays: 0,
                systemPointer: todayStr, // Report today for new installs
                isStandby: true 
            };
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const logical = new Date(logicalDayStr + 'T00:00:00');
        logical.setHours(0, 0, 0, 0);

        // Calculate delta between system logical day and actual clock
        const diffTime = today.getTime() - logical.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        const missedDates: string[] = [];
        
        // Generate list of dates from logical pointer up to (but not including) today
        let cursor = new Date(logical);
        while (cursor.getTime() < today.getTime()) {
            const dateISO = cursor.toISOString().split('T')[0];
            
            // Verify if this date is already archived
            const existsInArchive = archives.some(r => r.date === dateISO);
            
            if (!existsInArchive) {
                missedDates.push(dateISO);
            }
            
            cursor.setDate(cursor.getDate() + 1);
        }

        return { 
            isOutdated: missedDates.length > 0, 
            missedDates, 
            diffDays,
            systemPointer: logicalDayStr,
            isStandby: false
        };
    }, [lodgeData.currentBusinessDay, lodgeData.historicalReports]);
};

export const ChronologicalDesyncAlert: React.FC<{ onClick: () => void }> = ({ onClick }) => {
    const { t } = useLanguage();
    return (
        <button 
            onClick={onClick}
            className="w-full bg-gradient-to-r from-red-600 via-red-500 to-red-600 text-white py-3 px-4 flex items-center justify-between group hover:brightness-110 transition-all cursor-pointer animate-pulse z-[60]"
        >
            <div className="flex items-center gap-3">
                <div className="p-1 bg-white/20 rounded-lg">
                    <AlertTriangleIcon className="h-6 w-6 text-white" />
                </div>
                <div className="text-left">
                    <p className="font-black text-sm uppercase tracking-[0.2em]">{t('desync_alert')}</p>
                    <p className="text-[10px] opacity-90 uppercase font-bold tracking-tighter">
                        Archive Integrity Failure: Missing sequential report nodes detected
                    </p>
                </div>
            </div>
            <div className="px-5 py-1.5 bg-white text-red-600 rounded-full font-black text-[10px] uppercase shadow-lg group-hover:scale-105 transition-transform">
                Synchronize Ledger
            </div>
        </button>
    );
};

export const ChronologicalResolutionModal: React.FC<ChronologicalSyncProps> = ({ lodgeData, onAdvance, onManualEntry, currentUser }) => {
    const { t } = useLanguage();
    const { missedDates, systemPointer } = useChronologicalAnalysis(lodgeData);
    const [isProcessing, setIsProcessing] = useState(false);

    // Create a robust zero-valued report for skipped days
    const generateZeroReport = (date: string): DailyReportSummary => {
        const zeroValues = { 
            totalSale: 0, netExpense: 0, finalProfitCash: 0, finalProfitMobile: 0, 
            employeeCashInHand: 0, remainingYesterdayCash: 0, remainingYesterdayMobile: 0, 
            totalPending: 0, yesterdayBalance: { cash: 0, mobile: 0 }, 
            totalManagerExpenses: 0, totalEmployeeExpenses: 0 
        };
        
        const managerSnapshot: ManagerReportSnapshot = { room: { ...zeroValues }, kitchen: { ...zeroValues } };
        const employeeSnapshot: EmployeeReportSnapshot = {
            room: { totalSales: 0, totalExpenses: 0, totalMobile: 0, totalPending: 0, netCashRevenue: 0, cashInHand: 0 },
            kitchen: { totalSales: 0, totalExpenses: 0, totalMobile: 0, totalPending: 0, cashInHand: 0 }
        };
        
        const inventorySnapshot: InventoryItemSnapshot[] = lodgeData.inventory.map(item => ({
            id: item.id, name: item.name, price: item.price, startingStock: item.stock, input: 0, output: 0, finalStock: item.stock
        }));

        return {
            id: `report-sync-zero-${date}-${Date.now()}`,
            date,
            managerReportSnapshot: managerSnapshot,
            employeeReportSnapshot: employeeSnapshot,
            inventorySnapshot,
            roomSales: [], kitchenSales: [], roomExpenses: [], kitchenExpenses: [], managerExpenditures: [], bookings: [],
            submittedById: currentUser.id,
            submittedByName: currentUser.displayName || currentUser.name,
            roomClosingBalanceCash: 0, roomClosingBalanceMobile: 0,
            kitchenClosingBalanceCash: 0, kitchenClosingBalanceMobile: 0
        };
    };

    const handleSaveZero = async (date: string) => {
        setIsProcessing(true);
        // Visual processing delay for UX "Scan" effect
        await new Promise(r => setTimeout(r, 1200));
        const report = generateZeroReport(date);
        onAdvance(report);
        setIsProcessing(false);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-brand-dark/95 backdrop-blur-3xl">
            <div className="w-full max-w-4xl panel-glass border-2 border-amber-500/40 rounded-[2.5rem] overflow-hidden shadow-[0_0_120px_rgba(245,158,11,0.25)] animate-fade-in-scale relative">
                
                {/* Holographic Scanline Overlay */}
                <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_4px,3px_100%] opacity-20"></div>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-scan-light opacity-60 z-20"></div>
                
                <header className="p-10 border-b border-white/5 flex justify-between items-center bg-amber-500/10 relative z-20">
                    <div>
                        <h2 className="text-5xl font-black text-amber-500 font-serif uppercase tracking-tighter text-glow-gold">{t('resolution_console')}</h2>
                        <p className="text-[11px] font-black text-amber-600/70 uppercase tracking-[0.5em] mt-2">{t('locked_sequence')}</p>
                    </div>
                    <div className="text-right p-4 rounded-2xl bg-black/40 border border-white/5">
                        <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Logical Cursor</p>
                        <p className="text-3xl font-black text-white font-mono">{systemPointer}</p>
                    </div>
                </header>

                <main className="p-10 grid grid-cols-1 lg:grid-cols-5 gap-10 relative z-20">
                    {/* Left: Skip Detection List */}
                    <div className="lg:col-span-3 space-y-4 max-h-[45vh] overflow-y-auto pr-6 custom-scrollbar">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.3em]">{t('missed_days_node')}</h3>
                            <span className="px-3 py-1 bg-amber-500/20 text-amber-500 text-[10px] font-black rounded-full border border-amber-500/30">
                                {missedDates.length} GAP(S) FOUND
                            </span>
                        </div>
                        
                        {missedDates.map((date, idx) => {
                            const isEarliest = idx === 0;
                            return (
                                <AnimatedListItem key={date} index={idx}>
                                    <div className={`p-6 rounded-[1.5rem] border-2 transition-all flex items-center justify-between group ${
                                        isEarliest 
                                        ? 'bg-amber-500/15 border-amber-500/60 shadow-xl shadow-amber-500/5 ring-1 ring-amber-500/20' 
                                        : 'bg-white/5 border-white/5 opacity-30 grayscale'
                                    }`}>
                                        <div className="flex items-center gap-5">
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg border-2 transition-transform duration-500 ${
                                                isEarliest ? 'bg-amber-500 text-brand-dark border-amber-400 rotate-0' : 'bg-transparent border-gray-700 text-gray-600 rotate-45'
                                            }`}>
                                                {isEarliest ? <CheckIcon className="h-6 w-6" /> : <KeyIcon className="h-5 w-5" />}
                                            </div>
                                            <div>
                                                <p className={`font-black text-xl tracking-tight ${isEarliest ? 'text-white' : 'text-gray-600'}`}>{date}</p>
                                                <p className={`text-[10px] font-black uppercase tracking-widest ${isEarliest ? 'text-amber-500' : 'text-gray-700'}`}>
                                                    {isEarliest ? t('processing_node') : 'Sequence Locked'}
                                                </p>
                                            </div>
                                        </div>
                                        {isEarliest && isProcessing && (
                                            <div className="relative h-6 w-6">
                                                <div className="absolute inset-0 border-t-2 border-amber-500 rounded-full animate-spin"></div>
                                            </div>
                                        )}
                                    </div>
                                </AnimatedListItem>
                            );
                        })}
                    </div>

                    {/* Right: Resolution Control Command */}
                    <div className="lg:col-span-2 flex flex-col justify-center space-y-8">
                        <div className="p-8 rounded-[2rem] bg-brand-dark/80 border border-white/10 shadow-2xl relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 opacity-50"></div>
                            <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <TrendingUpIcon className="h-4 w-4" />
                                Synchronizer Logic
                            </h4>
                            <p className="text-sm text-gray-400 leading-relaxed font-bold">
                                Chronological gaps detected between archived reports and local clock. 
                                <br/><br/>
                                System requires sequential closure of node <span className="text-white font-mono bg-white/5 px-2 py-0.5 rounded">{missedDates[0]}</span> before real-time operations can resume.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <button 
                                onClick={() => handleSaveZero(missedDates[0])}
                                disabled={isProcessing}
                                className="w-full py-6 rounded-[1.5rem] holographic-button-red text-white font-black uppercase tracking-[0.25em] text-xs group relative overflow-hidden"
                            >
                                <span className="relative z-10 group-hover:scale-110 transition-transform inline-block">{t('save_zero')}</span>
                                <p className="relative z-10 text-[9px] opacity-60 font-black normal-case tracking-normal mt-1">{t('zero_report_note')}</p>
                                <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-amber-600 opacity-0 group-hover:opacity-20 transition-opacity"></div>
                            </button>

                            <button 
                                onClick={() => onManualEntry(missedDates[0])}
                                disabled={isProcessing}
                                className="w-full py-5 rounded-[1.5rem] bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-400 font-black uppercase tracking-[0.2em] text-[10px]"
                            >
                                {t('make_report')}
                                <p className="text-[8px] opacity-50 font-black normal-case tracking-normal mt-1">{t('manual_report_note')}</p>
                            </button>
                        </div>
                    </div>
                </main>
                
                <footer className="p-6 bg-black/40 text-center border-t border-white/5 relative z-20">
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-[0.6em] animate-pulse">
                        Ledger Integrity Protection Active // Automated Checkpoint
                    </p>
                </footer>
            </div>
        </div>
    );
};
