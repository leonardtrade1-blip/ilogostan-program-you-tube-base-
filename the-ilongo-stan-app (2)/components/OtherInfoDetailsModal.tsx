
import React, { useState } from 'react';
import { Sale } from '../types';
import AnimatedListItem from './shared/AnimatedListItem';
import { useLanguage } from '../contexts/LanguageContext';

interface OtherInfoDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  checkedOutSales: Sale[];
  resoldSales: Sale[];
  advancedSales: Sale[];
  notSoldRooms: { name: string, status: string }[];
}

const formatDateTime = (isoString?: string) => {
    if (!isoString) return 'N/A';
    return new Date(isoString).toLocaleString('en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
    });
};

const OtherInfoDetailsModal: React.FC<OtherInfoDetailsModalProps> = ({ isOpen, onClose, checkedOutSales, resoldSales, advancedSales, notSoldRooms }) => {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState<'checkedOut' | 'resold' | 'advanced' | 'notSold'>('checkedOut');
    
    if (!isOpen) return null;

    const getTabClass = (tabName: 'checkedOut' | 'resold' | 'advanced' | 'notSold') => {
        return `flex-1 py-3 text-center font-bold tracking-wider text-[10px] sm:text-xs transition-all duration-300 outline-none transform hover:-translate-y-1 ${
        activeTab === tabName 
            ? 'text-brand-cyan border-b-2 border-brand-cyan' 
            : 'text-gray-500 hover:text-gray-200 border-b-2 border-transparent'
        }`;
    };

    const renderContent = () => {
        let data, columns;
        switch (activeTab) {
            case 'checkedOut':
                data = checkedOutSales;
                columns = [
                    { header: "Room", accessor: (s: Sale) => s.itemName },
                    { header: "Customer", accessor: (s: Sale) => s.customerName || 'N/A' },
                    { header: "Checkout Time", accessor: (s: Sale) => formatDateTime(s.checkoutTimestamp) },
                    { header: "Recorded By", accessor: (s: Sale) => s.recordedByName },
                    { header: "Price", accessor: (s: Sale) => `$${s.price.toFixed(2)}` },
                ];
                break;
            case 'resold':
                 data = resoldSales;
                columns = [
                    { header: "Room", accessor: (s: Sale) => s.itemName },
                    { header: "Customer", accessor: (s: Sale) => s.customerName || 'N/A' },
                    { header: "Sale Time", accessor: (s: Sale) => formatDateTime(s.saleTimestamp) },
                    { header: "Recorded By", accessor: (s: Sale) => s.recordedByName },
                    { header: "Price", accessor: (s: Sale) => `$${s.price.toFixed(2)}` },
                ];
                break;
            case 'advanced':
                data = advancedSales;
                 columns = [
                    { header: "Room", accessor: (s: Sale) => s.itemName },
                    { header: "Customer", accessor: (s: Sale) => s.customerName || 'N/A' },
                    { header: "Description", accessor: (s: Sale) => s.description || '-' },
                    { header: "Recorded By", accessor: (s: Sale) => s.recordedByName },
                    { header: "Price", accessor: (s: Sale) => `$${s.price.toFixed(2)}` },
                ];
                break;
            case 'notSold':
                data = notSoldRooms;
                columns = [
                    { header: "Room Name", accessor: (item: any) => item.name },
                    { header: "Status Reason", accessor: (item: any) => {
                        const isAfterCheckout = item.status.includes('after check out');
                        return (
                            <span className={isAfterCheckout ? 'text-amber-400 font-bold' : 'text-gray-400'}>
                                {item.status}
                            </span>
                        );
                    }},
                ];
                break;
        }

        return (
             <div className="space-y-3">
                {data.length > 0 ? (
                    <table className="w-full text-left table-scanner-effect">
                        <thead className="border-b-2 border-brand-cyan/40">
                            <tr>
                                {columns.map(c => <th key={c.header} className="p-3 text-brand-cyan tracking-wider text-[10px] uppercase font-black">{c.header}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                        {data.map((item, index) => (
                            <AnimatedListItem key={index} index={index}>
                                <tr className="border-b border-gray-700/50">
                                    {columns.map(c => <td key={c.header} className="p-3 text-sm">{c.accessor(item)}</td>)}
                                </tr>
                            </AnimatedListItem>
                        ))}
                        </tbody>
                    </table>
                ) : (
                    <p className="text-center text-gray-500 pt-10">No data available for this category.</p>
                )}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in-scale">
            <div className="w-full max-w-5xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[85vh]">
                <div className="flex-shrink-0">
                    <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold mb-4">
                        {t('other_info')}
                    </h2>
                     <div className="flex border-b border-white/10 flex-wrap">
                        <button onClick={() => setActiveTab('checkedOut')} className={getTabClass('checkedOut')}>Checked Out ({checkedOutSales.length})</button>
                        <button onClick={() => setActiveTab('resold')} className={getTabClass('resold')}>Resold ({resoldSales.length})</button>
                        <button onClick={() => setActiveTab('advanced')} className={getTabClass('advanced')}>Advanced ({advancedSales.length})</button>
                        <button onClick={() => setActiveTab('notSold')} className={getTabClass('notSold')}>{t('tab_not_sold_rooms')} ({notSoldRooms.length})</button>
                     </div>
                </div>

                <div className="flex-grow overflow-y-auto mt-4 pr-4 custom-scrollbar">
                    {renderContent()}
                </div>

                <div className="mt-8 flex justify-end flex-shrink-0">
                    <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button">
                        {t('close')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OtherInfoDetailsModal;
