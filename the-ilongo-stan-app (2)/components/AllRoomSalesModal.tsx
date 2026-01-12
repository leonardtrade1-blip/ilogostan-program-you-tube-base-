
import React, { useState } from 'react';
import { Sale, PaymentMethod, SaleStatus } from '../types';
import { DeleteIcon, CheckIcon, EditIcon } from './Icons';

interface AllRoomSalesModalProps {
  sales: Sale[];
  onClose: () => void;
  onDelete: (saleId: string) => void;
  onClearPending: (sale: Sale) => void;
  onEdit: (sale: Sale) => void;
}

const formatDateTime = (isoString: string) => {
    if (!isoString) return 'N/A';
    return new Date(isoString).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

const AllRoomSalesModal: React.FC<AllRoomSalesModalProps> = ({ sales, onClose, onDelete, onClearPending, onEdit }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredSales = sales
        .filter(sale => 
            sale.itemName.toLowerCase().includes(searchTerm.toLowerCase()) || 
            sale.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            sale.recordedByName.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => new Date(b.saleTimestamp).getTime() - new Date(a.saleTimestamp).getTime());

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[80] p-4">
            <div className="w-full max-w-6xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[85vh] shadow-2xl border border-white/10 animate-fade-in-scale">
                
                {/* Header matching Expense Style */}
                <div className="flex-shrink-0 flex justify-between items-center border-b border-brand-cyan/20 pb-4 mb-4">
                    <div>
                        <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">
                            Room Sales Ledger
                        </h2>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.3em] mt-1">Transaction History Node</p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <input 
                            type="text"
                            placeholder="Search by room, guest, or staff..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-72 px-4 py-2 bg-brand-gray/70 border border-brand-cyan/20 rounded-md focus:outline-none transition-all duration-300 input-glow text-sm text-white"
                        />
                         <button 
                            onClick={onClose} 
                            className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Table Body */}
                <div className="flex-grow overflow-y-auto pr-2">
                    {filteredSales.length > 0 ? (
                        <table className="w-full text-left table-scanner-effect">
                            <thead className="border-b-2 border-brand-cyan/40 sticky top-0 bg-brand-dark/80 backdrop-blur-sm z-10">
                                <tr>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest">Time</th>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest">Room</th>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest">Guest</th>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest">Staff</th>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest">Status</th>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest text-right">Amount</th>
                                    <th className="p-3 text-brand-cyan uppercase text-[10px] font-black tracking-widest text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSales.map(sale => {
                                    const isPending = sale.paymentMethod === PaymentMethod.Pending;
                                    const isCheckedOut = sale.status === SaleStatus.CheckedOut;
                                    const outstanding = sale.price - (sale.partialAmountPaid || 0);

                                    return (
                                        <tr key={sale.id} className={`border-b border-gray-700/50 hover:bg-brand-cyan/5 transition-all group ${isPending ? 'bg-amber-900/10' : ''}`}>
                                            <td className="p-3 font-mono text-xs text-gray-500 whitespace-nowrap">{formatDateTime(sale.saleTimestamp)}</td>
                                            <td className="p-3">
                                                <span className="font-bold text-white text-sm">{sale.itemName}</span>
                                                {sale.isResale && <span className="ml-2 text-[9px] bg-brand-purple/20 text-brand-purple px-2 py-0.5 rounded border border-brand-purple/30 font-black">RESALE</span>}
                                            </td>
                                            <td className="p-3 text-sm text-gray-300">{sale.customerName || <span className="italic text-gray-600">N/A</span>}</td>
                                            <td className="p-3 text-xs text-gray-400 font-semibold">{sale.recordedByName}</td>
                                            <td className="p-3">
                                                {isPending ? (
                                                    <span className="text-amber-400 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                                                        <div className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse"></div>
                                                        PENDING
                                                    </span>
                                                ) : (
                                                    <span className={`${isCheckedOut ? 'text-gray-500' : 'text-green-400'} font-bold text-[10px] uppercase tracking-wider`}>
                                                        {isCheckedOut ? 'ARCHIVED' : 'ACTIVE'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3 text-right">
                                                <div className="flex flex-col items-end">
                                                    <span className={`font-mono font-bold ${isPending ? 'text-amber-400' : 'text-brand-gold'}`}>
                                                        ${(isPending ? outstanding : sale.price).toFixed(2)}
                                                    </span>
                                                    {isPending && sale.partialAmountPaid ? (
                                                        <span className="text-[9px] text-gray-500 italic">Paid: ${sale.partialAmountPaid.toFixed(2)}</span>
                                                    ) : null}
                                                </div>
                                            </td>
                                            <td className="p-3">
                                                <div className="flex justify-center items-center gap-2">
                                                    {isPending && (
                                                        <button 
                                                            onClick={() => onClearPending(sale)} 
                                                            className="bg-amber-500/10 hover:bg-amber-500 text-amber-500 hover:text-brand-dark px-2 py-1 rounded text-[9px] font-bold uppercase transition-all border border-amber-500/30"
                                                        >
                                                            Settle
                                                        </button>
                                                    )}
                                                    <button 
                                                        onClick={() => onEdit(sale)} 
                                                        className="text-gray-500 hover:text-brand-cyan transition-colors"
                                                        title="Edit"
                                                    >
                                                        <EditIcon />
                                                    </button>
                                                    <button 
                                                        onClick={() => onDelete(sale.id)} 
                                                        className="text-gray-500 hover:text-red-500 transition-colors"
                                                        title="Delete"
                                                    >
                                                        <DeleteIcon />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <div className="text-center py-20 text-gray-600">
                             <p className="text-xl font-serif tracking-widest uppercase">No sales found.</p>
                        </div>
                    )}
                </div>

                {/* Footer matching Expense Modal */}
                <div className="mt-8 flex justify-end flex-shrink-0">
                    <button 
                        onClick={onClose} 
                        className="py-2 px-8 font-bold rounded-full holographic-button"
                    >
                        Close Ledger
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AllRoomSalesModal;
