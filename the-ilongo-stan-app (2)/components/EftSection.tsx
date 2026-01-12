
import React, { useState, useMemo, useRef } from 'react';
import { LodgeData, User, EftReceipt, EftDailyReport } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import ConfirmationModal from './ConfirmationModal';
import AnimatedListItem from './shared/AnimatedListItem';
import { DeleteIcon, DocumentSearchIcon, TrendingUpIcon, PrinterIcon } from './Icons';
import { generateEftReportBlob } from '../utils/pdfGenerator';
import PdfPreviewModal from './PdfPreviewModal';

interface EftSectionProps {
    lodgeData: LodgeData;
    setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
    currentUser: User;
    initialTab?: 'daily' | 'analysis';
}

// Helper to format date
const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
};

const formatCurrency = (val: number) => `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const EftSection: React.FC<EftSectionProps> = ({ lodgeData, setLodgeData, currentUser, initialTab = 'daily' }) => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState<'daily' | 'analysis'>(initialTab);
    
    // --- DAILY TAB STATE ---
    const [roomInput, setRoomInput] = useState('');
    const [customModalOpen, setCustomModalOpen] = useState(false);
    const [customRoomName, setCustomRoomName] = useState('');
    const [customPrice, setCustomPrice] = useState('');
    const [confirmSubmitModal, setConfirmSubmitModal] = useState(false);
    
    // Suggestion State
    const [suggestions, setSuggestions] = useState<{id: string, name: string, price: number}[]>([]);
    const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    
    // --- ANALYSIS TAB STATE ---
    const today = new Date().toISOString().split('T')[0];
    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);
    
    // --- PDF STATE ---
    const [pdfPreview, setPdfPreview] = useState<{ url: string, filename: string } | null>(null);

    // --- DAILY LOGIC ---
    
    const taxRate = lodgeData.settings.taxRate || 18;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setRoomInput(val);
        if (val.trim()) {
            const matches = lodgeData.rooms.filter(r => r.name.toLowerCase().includes(val.toLowerCase()));
            setSuggestions(matches);
            setShowSuggestions(true);
            setSelectedSuggestionIndex(0);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
            setSelectedSuggestionIndex(-1);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (suggestions.length > 0) {
                setSelectedSuggestionIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : 0));
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (suggestions.length > 0) {
                setSelectedSuggestionIndex(prev => (prev > 0 ? prev - 1 : suggestions.length - 1));
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (showSuggestions && suggestions.length > 0 && selectedSuggestionIndex >= 0) {
                const room = suggestions[selectedSuggestionIndex];
                addReceipt(room.name, room.price, false);
            } else if (roomInput.trim()) {
                // Try to find exact match if specific text typed
                const room = lodgeData.rooms.find(r => r.name.toLowerCase() === roomInput.trim().toLowerCase());
                if (room) {
                    addReceipt(room.name, room.price, false);
                }
            }
        } else if (e.key === 'Escape') {
            setShowSuggestions(false);
        }
    };

    const addReceipt = (roomName: string, price: number, isCustom: boolean) => {
        const newReceipt: EftReceipt = {
            id: `eft-${Date.now()}`,
            roomName,
            price,
            timestamp: new Date().toISOString(),
            recordedBy: currentUser.displayName || currentUser.name,
            isCustomPrice: isCustom
        };
        setLodgeData(prev => ({
            ...prev,
            eftReceipts: [...prev.eftReceipts, newReceipt]
        }));
        
        // Reset Inputs & Return Focus
        setRoomInput('');
        setSuggestions([]);
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
        setCustomModalOpen(false);
        setCustomRoomName('');
        setCustomPrice('');
        
        // Keep focus on input for rapid entry if not custom modal
        if (!isCustom) {
            setTimeout(() => inputRef.current?.focus(), 0);
        }
    };

    const handleAddCustom = () => {
        const price = parseFloat(customPrice);
        if (customRoomName.trim() && !isNaN(price) && price > 0) {
            addReceipt(customRoomName, price, true);
        }
    };

    const deleteReceipt = (id: string) => {
        setLodgeData(prev => ({
            ...prev,
            eftReceipts: prev.eftReceipts.filter(r => r.id !== id)
        }));
    };

    const dailyTotal = useMemo(() => lodgeData.eftReceipts.reduce((sum, r) => sum + r.price, 0), [lodgeData.eftReceipts]);
    const dailyTax = dailyTotal * (taxRate / 100);

    const handleSubmitReport = () => {
        const report: EftDailyReport = {
            id: `eft-report-${Date.now()}`,
            date: today,
            receipts: lodgeData.eftReceipts,
            totalValue: dailyTotal,
            totalTax: dailyTax,
            taxRateUsed: taxRate,
            submittedBy: currentUser.displayName || currentUser.name
        };

        setLodgeData(prev => ({
            ...prev,
            eftArchives: [...prev.eftArchives, report],
            eftReceipts: []
        }));
        setConfirmSubmitModal(false);
    };
    
    const handlePrintDaily = () => {
        const { url, filename } = generateEftReportBlob({
            receipts: lodgeData.eftReceipts,
            totalValue: dailyTotal,
            totalTax: dailyTax
        }, language);
        setPdfPreview({ url, filename });
    };

    // --- ANALYSIS LOGIC ---

    const analysisData = useMemo(() => {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Include end date

        const reportsInRange = (lodgeData.eftArchives || []).filter(r => {
            if (!r || !r.date) return false;
            const rDate = new Date(r.date);
            return rDate >= start && rDate <= end;
        });

        // Aggregate individual receipts for the table
        const aggregatedReceipts = reportsInRange.flatMap(r => (r.receipts || []).map(rec => ({
            ...rec,
            date: r.date // Attach report date for context
        })));

        const totalValue = reportsInRange.reduce((sum, r) => sum + (r.totalValue || 0), 0);
        const totalTax = reportsInRange.reduce((sum, r) => sum + (r.totalTax || 0), 0);

        return {
            reportsInRange,
            totalValue,
            totalTax,
            receipts: aggregatedReceipts.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        };
    }, [lodgeData.eftArchives, startDate, endDate]);
    
    const handlePrintAnalysis = () => {
        if (analysisData.receipts.length === 0) return;
        const { url, filename } = generateEftReportBlob({
            receipts: analysisData.receipts,
            totalValue: analysisData.totalValue,
            totalTax: analysisData.totalTax,
            dateRange: `${new Date(startDate).toLocaleDateString(language === 'sw' ? 'sw-TZ' : 'en-US')} - ${new Date(endDate).toLocaleDateString(language === 'sw' ? 'sw-TZ' : 'en-US')}`
        }, language);
        setPdfPreview({ url, filename });
    };

    const getTabClass = (tabName: 'daily' | 'analysis') => {
        return `relative py-3 px-6 font-bold tracking-wider text-lg transition-all duration-300 outline-none transform hover:-translate-y-1 ${
          activeTab === tabName 
            ? 'text-brand-purple text-glow-cyan border-b-2 border-brand-purple' 
            : 'text-gray-500 hover:text-gray-200'
        }`;
    };

    return (
        <div className="w-full space-y-6">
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

            <div className="flex border-b border-white/10 mb-6">
                <button onClick={() => setActiveTab('daily')} className={getTabClass('daily')}>{t('daily_input')}</button>
                <button onClick={() => setActiveTab('analysis')} className={getTabClass('analysis')}>{t('archives_analysis')}</button>
            </div>

            {/* --- TAB 1: DAILY INPUT --- */}
            {activeTab === 'daily' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in-down">
                    {/* Left Column: Input Console & List */}
                    <div className="lg:col-span-2 space-y-6">
                        
                        {/* 1. EFT Entry Console (Matches RoomManagement style) */}
                        <div className="panel-glass p-5 rounded-xl border border-brand-purple/20 shadow-lg shadow-brand-purple/10 relative overflow-visible z-20">
                             <div className="flex justify-between items-center mb-3">
                                <h3 className="text-xl font-bold text-brand-purple font-serif text-glow-gold uppercase tracking-widest">{t('eft_receipt_input')}</h3>
                             </div>
                             
                             <div className="space-y-4">
                                 <div className="relative group">
                                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">{t('enter_room_name_receipt')}</label>
                                    <input 
                                        ref={inputRef}
                                        type="text" 
                                        autoComplete="off"
                                        value={roomInput}
                                        onChange={handleInputChange}
                                        onKeyDown={handleKeyDown}
                                        placeholder={t('search')}
                                        className="w-full text-lg font-bold bg-brand-dark/80 border border-brand-purple/30 rounded-md py-3 px-4 focus:outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple/50 transition-all text-white placeholder-gray-600 font-sans shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)] input-glow"
                                    />
                                    
                                    {/* Robust Autocomplete Dropdown */}
                                    {showSuggestions && suggestions.length > 0 && (
                                        <div className="absolute left-0 right-0 top-full mt-1 bg-brand-dark/95 backdrop-blur-md border border-brand-purple/30 rounded-md shadow-2xl max-h-60 overflow-y-auto z-50 divide-y divide-white/5">
                                            {suggestions.map((room, index) => (
                                                <div 
                                                    key={room.id}
                                                    onClick={() => addReceipt(room.name, room.price, false)}
                                                    onMouseEnter={() => setSelectedSuggestionIndex(index)}
                                                    className={`px-4 py-3 cursor-pointer flex justify-between items-center transition-colors ${
                                                        index === selectedSuggestionIndex 
                                                            ? 'bg-brand-purple/20 border-l-4 border-brand-purple' 
                                                            : 'hover:bg-white/5 border-l-4 border-transparent'
                                                    }`}
                                                >
                                                    <span className="font-bold text-sm text-white">{room.name}</span>
                                                    <span className={`text-xs font-mono font-bold ${index === selectedSuggestionIndex ? 'text-brand-purple' : 'text-gray-400'}`}>
                                                        ${room.price}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                 </div>

                                 {/* Action Buttons Row */}
                                 <div className="grid grid-cols-1 gap-3">
                                     <button 
                                        onClick={() => setCustomModalOpen(true)} 
                                        className="h-12 rounded-md font-bold text-sm uppercase tracking-wider transition-all bg-brand-purple/20 border border-brand-purple/50 text-brand-purple hover:bg-brand-purple/40 shadow-[0_0_10px_rgba(147,51,234,0.1)] hover:shadow-[0_0_15px_rgba(147,51,234,0.3)] flex items-center justify-center gap-2"
                                     >
                                        <span>{t('custom_receipt')}</span>
                                        <span className="text-xs opacity-70 normal-case">(Manual Price)</span>
                                     </button>
                                 </div>
                             </div>
                        </div>

                        {/* List */}
                        <div className="p-6 rounded-lg panel-glass min-h-[300px] z-10">
                            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                <DocumentSearchIcon className="w-6 h-6 text-brand-purple" />
                                {t('todays_receipts')}
                            </h3>
                            <div className="space-y-2">
                                {lodgeData.eftReceipts.length > 0 ? (
                                    lodgeData.eftReceipts.slice().reverse().map((r, idx) => (
                                        <AnimatedListItem key={r.id} index={idx}>
                                            <div className="flex justify-between items-center p-3 bg-brand-dark/40 rounded-md border border-white/5 hover:border-brand-purple/30 transition-colors group">
                                                <div>
                                                    <p className="font-bold text-gray-200 group-hover:text-brand-purple transition-colors">{r.roomName} {r.isCustomPrice && <span className="text-xs text-amber-400">({t('custom_price')})</span>}</p>
                                                    <p className="text-xs text-gray-500">{formatDate(r.timestamp)}</p>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <p className="font-mono font-bold text-brand-gold">{formatCurrency(r.price)}</p>
                                                    <button onClick={() => deleteReceipt(r.id)} className="text-gray-500 hover:text-red-400 transition-transform hover:scale-110"><DeleteIcon /></button>
                                                </div>
                                            </div>
                                        </AnimatedListItem>
                                    ))
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-10 text-gray-500 opacity-50">
                                        <DocumentSearchIcon className="w-12 h-12 mb-2" />
                                        <p>{t('no_receipts_today')}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Report */}
                    <div className="lg:col-span-1">
                        <div className="p-6 rounded-lg bg-gradient-to-b from-brand-dark to-brand-purple/10 border border-brand-purple/30 h-full flex flex-col justify-between panel-3d sticky top-6">
                            <div>
                                <div className="flex justify-between items-center mb-6 border-b border-brand-purple/20 pb-4">
                                    <h3 className="text-2xl font-black text-white font-serif">{t('daily_eft_report')}</h3>
                                    <button onClick={handlePrintDaily} disabled={lodgeData.eftReceipts.length === 0} className="p-2 rounded-full hover:bg-white/10 text-brand-purple transition-colors disabled:opacity-30"><PrinterIcon /></button>
                                </div>
                                <div className="space-y-6">
                                    <div>
                                        <p className="text-sm text-gray-400 uppercase tracking-wider mb-1">{t('total_receipt_value')}</p>
                                        <p className="text-5xl font-black text-brand-gold text-glow-gold tracking-tight">{formatCurrency(dailyTotal)}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-400 uppercase tracking-wider mb-1">{t('number_of_receipts')}</p>
                                        <p className="text-2xl font-bold text-white">{lodgeData.eftReceipts.length}</p>
                                    </div>
                                    <div className="pt-6 border-t border-brand-purple/30">
                                        <div className="flex justify-between mb-2">
                                            <p className="text-sm text-gray-400">{t('tax_rate')}</p>
                                            <p className="text-sm font-bold text-white bg-brand-purple/20 px-2 rounded">{taxRate}%</p>
                                        </div>
                                        <p className="text-sm text-brand-purple uppercase tracking-wider font-bold mb-1">{t('estimated_tax')}</p>
                                        <p className="text-3xl font-bold text-brand-purple text-glow-cyan">{formatCurrency(dailyTax)}</p>
                                    </div>
                                </div>
                                
                                {/* Info Banner linking to Final Report */}
                                <div className="mt-8 p-4 bg-brand-cyan/10 border border-brand-cyan/30 rounded-lg text-[10px] text-brand-cyan font-bold uppercase tracking-widest leading-relaxed">
                                    Note: This list is automatically archived when the Manager submits the "Final Daily Report".
                                </div>
                            </div>
                            <button 
                                onClick={() => setConfirmSubmitModal(true)} 
                                disabled={lodgeData.eftReceipts.length === 0}
                                className="w-full py-4 mt-8 bg-brand-purple hover:bg-brand-purple/80 text-white font-bold rounded-lg shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:shadow-[0_0_30px_rgba(124,58,237,0.5)] transition-all transform hover:-translate-y-1 disabled:opacity-50 disabled:shadow-none disabled:translate-y-0"
                            >
                                {t('submit_eft_report')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- TAB 2: ARCHIVES & ANALYSIS --- */}
            {activeTab === 'analysis' && (
                <div className="space-y-8 animate-fade-in-down">
                    <div className="flex flex-wrap items-center justify-between p-4 rounded-lg panel-glass border-b-2 border-brand-purple/20">
                        <div className="flex flex-wrap items-center gap-4">
                            <h3 className="text-xl font-bold text-brand-purple mr-4">{t('general_eft_report')}</h3>
                            <div className="flex items-center gap-2">
                                <label className="text-sm font-bold text-gray-400">{t('from')}</label>
                                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input-glow px-3 py-2 rounded-md font-mono text-sm" />
                            </div>
                            <div className="flex items-center gap-2">
                                <label className="text-sm font-bold text-gray-400">{t('to')}</label>
                                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="input-glow px-3 py-2 rounded-md font-mono text-sm" />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={handlePrintAnalysis} disabled={analysisData.receipts.length === 0} className="holographic-button px-6 py-2 rounded-md font-bold flex items-center gap-2 disabled:opacity-50">
                                <PrinterIcon className="w-5 h-5" />
                                {t('print_report')}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-lg panel-inset-glass flex items-center justify-between border-l-4 border-brand-gold">
                            <div>
                                <p className="text-sm text-gray-400 uppercase tracking-wider">{t('total_value_range')}</p>
                                <p className="text-4xl font-black text-brand-gold mt-1">{formatCurrency(analysisData.totalValue)}</p>
                            </div>
                            <TrendingUpIcon className="h-12 w-12 text-brand-gold/20" />
                        </div>
                        <div className="p-6 rounded-lg panel-inset-glass flex items-center justify-between border-l-4 border-brand-purple">
                            <div>
                                <p className="text-sm text-gray-400 uppercase tracking-wider">{t('total_tax_range')}</p>
                                <p className="text-4xl font-black text-brand-purple mt-1">{formatCurrency(analysisData.totalTax)}</p>
                            </div>
                            <DocumentSearchIcon className="h-12 w-12 text-brand-purple/20" />
                        </div>
                    </div>

                    <div className="p-6 rounded-lg panel-glass">
                        <h4 className="text-lg font-bold text-white mb-4 border-b border-white/10 pb-4">{t('receipt_database')}</h4>
                        <div className="max-h-[500px] overflow-y-auto pr-2">
                            <table className="w-full text-left table-scanner-effect">
                                <thead className="sticky top-0 bg-brand-dark/95 backdrop-blur z-10 border-b border-brand-purple/50 shadow-lg">
                                    <tr>
                                        <th className="p-4 text-brand-purple tracking-wider">{t('receipt_date')}</th>
                                        <th className="p-4 text-brand-purple tracking-wider">{t('receipt_room')}</th>
                                        <th className="p-4 text-brand-purple tracking-wider text-right">{t('receipt_value')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {analysisData.receipts.length > 0 ? (
                                        analysisData.receipts.map((r, i) => (
                                            <AnimatedListItem key={`${r.id}-${i}`} index={i}>
                                                <tr className="border-b border-gray-700/50 hover:bg-brand-purple/10 transition-colors">
                                                    <td className="p-4 text-sm font-mono text-gray-400">{r.date} <span className="text-xs opacity-50 ml-2">({new Date(r.timestamp).toLocaleTimeString()})</span></td>
                                                    <td className="p-4 font-semibold text-gray-200">
                                                        {r.roomName}
                                                        {r.isCustomPrice && <span className="ml-2 text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded">CUSTOM</span>}
                                                    </td>
                                                    <td className="p-4 text-right font-mono font-bold text-brand-gold">{formatCurrency(r.price)}</td>
                                                </tr>
                                            </AnimatedListItem>
                                        ))
                                    ) : (
                                        <tr><td colSpan={3} className="p-10 text-center text-gray-500">{t('no_data_range')}</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Custom Price Modal */}
            {customModalOpen && (
                <div className="fixed inset-0 bg-brand-dark/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-scale">
                    <div className="w-full max-w-md p-8 rounded-xl panel-glass border border-brand-purple/50 shadow-[0_0_50px_rgba(124,58,237,0.2)]">
                        <h3 className="text-2xl font-bold text-brand-purple mb-6 text-center">{t('custom_receipt')}</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Item / Room Name</label>
                                <input type="text" value={customRoomName} onChange={e => setCustomRoomName(e.target.value)} className="w-full p-3 bg-brand-dark rounded border border-white/20 input-glow" autoFocus />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Price</label>
                                <input type="number" value={customPrice} onChange={e => setCustomPrice(e.target.value)} className="w-full p-3 bg-brand-dark rounded border border-white/20 input-glow" />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 mt-8">
                            <button onClick={() => setCustomModalOpen(false)} className="px-6 py-2 text-gray-400 hover:text-white font-bold transition-colors">{t('cancel')}</button>
                            <button onClick={handleAddCustom} className="px-8 py-2 bg-brand-purple text-white font-bold rounded-md hover:bg-brand-purple/80 hover:shadow-lg transition-all">{t('add')}</button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmationModal
                isOpen={confirmSubmitModal}
                onClose={() => setConfirmSubmitModal(false)}
                onConfirm={handleSubmitReport}
                title={t('submit_eft_report')}
            >
                <p className="text-gray-300">{t('submit_eft_confirm')}</p>
                <div className="mt-6 p-4 bg-brand-purple/10 rounded-lg border border-brand-purple/30 flex justify-center items-center gap-4">
                    <span className="text-gray-400 uppercase text-sm font-bold">Total to Archive:</span>
                    <span className="text-3xl font-black text-brand-purple text-glow-cyan">{formatCurrency(dailyTotal)}</span>
                </div>
            </ConfirmationModal>
        </div>
    );
};

export default EftSection;
