import React, { useState } from 'react';
import { Sale, PaymentMethod } from '../types';
import { EditIcon, DeleteIcon } from './Icons';

interface AllKitchenSalesModalProps {
  sales: Sale[];
  onClose: () => void;
  onEdit: (sale: Sale) => void;
  onDelete: (saleId: string) => void;
  onClearPending: (sale: Sale) => void;
}

const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
};

const AllKitchenSalesModal: React.FC<AllKitchenSalesModalProps> = ({ sales, onClose, onEdit, onDelete, onClearPending }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredSales = sales
        .filter(sale => 
            sale.itemName.toLowerCase().includes(searchTerm.toLowerCase()) || 
            sale.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => new Date(b.saleTimestamp).getTime() - new Date(a.saleTimestamp).getTime());

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="w-full max-w-4xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[80vh]">
                <div className="flex-shrink-0 flex justify-between items-center border-b border-brand-cyan/20 pb-4 mb-4">
                    <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">
                        All Kitchen Sales
                    </h2>
                    <input 
                        type="text"
                        placeholder="Search by item or customer..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-4 py-2 bg-brand-gray/70 border border-brand-cyan/20 rounded-md focus:outline-none transition-all duration-300 input-glow"
                    />
                </div>

                <div className="flex-grow overflow-y-auto pr-4">
                    {filteredSales.length > 0 ? (
                        <table className="w-full text-left table-scanner-effect">
                            <thead className="border-b-2 border-brand-cyan/40 sticky top-0 bg-brand-dark/80 backdrop-blur-sm">
                                <tr>
                                    <th className="p-3 text-brand-cyan tracking-wider">Date</th>
                                    <th className="p-3 text-brand-cyan tracking-wider">Item</th>
                                    <th className="p-3 text-brand-cyan tracking-wider">Customer</th>
                                    <th className="p-3 text-brand-cyan tracking-wider">Payment</th>
                                    <th className="p-3 text-brand-cyan tracking-wider text-right">Amount</th>
                                    <th className="p-3 text-brand-cyan tracking-wider text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSales.map(sale => (
                                    <tr key={sale.id} className={`border-b border-gray-700/50 ${sale.paymentMethod === PaymentMethod.Pending ? 'bg-amber-900/20' : ''}`}>
                                        <td className="p-3 font-mono text-sm text-gray-400">{formatDate(sale.saleTimestamp)}</td>
                                        <td className="p-3 font-semibold">{sale.quantity}x {sale.itemName}</td>
                                        <td className="p-3 text-gray-300">{sale.customerName || 'N/A'}</td>
                                        <td className={`p-3 font-bold ${sale.paymentMethod === PaymentMethod.Pending ? 'text-amber-400' : 'text-gray-300'}`}>{sale.paymentMethod}</td>
                                        <td className="p-3 text-right text-brand-gold font-semibold">${sale.price.toFixed(2)}</td>
                                        <td className="p-3 text-center">
                                            <div className="flex justify-center items-center space-x-2">
                                                {sale.paymentMethod === PaymentMethod.Pending ? (
                                                    <button onClick={() => onClearPending(sale)} className="bg-amber-500/80 text-white px-3 py-1 text-xs rounded-lg hover:bg-amber-500 transition-all transform hover:scale-105">
                                                        Clear
                                                    </button>
                                                ) : <div className="w-[55px]"></div>}
                                                <button onClick={() => onEdit(sale)} className="text-gray-400 hover:text-brand-cyan transition-colors"><EditIcon /></button>
                                                <button onClick={() => onDelete(sale.id)} className="text-gray-400 hover:text-red-400 transition-colors"><DeleteIcon /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="text-center text-gray-500 py-10">No kitchen sales found.</p>
                    )}
                </div>

                <div className="mt-8 flex justify-end flex-shrink-0">
                    <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AllKitchenSalesModal;