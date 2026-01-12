import React, { useState } from 'react';
import { Expense } from '../types';
import { EditIcon, DeleteIcon } from './Icons';

interface AllExpensesModalProps {
  expenses: Expense[];
  onClose: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => void;
}

const formatDateTime = (isoString: string) => {
    return new Date(isoString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
};

const AllExpensesModal: React.FC<AllExpensesModalProps> = ({ expenses, onClose, onEdit, onDelete }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredExpenses = expenses
        .filter(exp => exp.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="w-full max-w-3xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[80vh]">
                <div className="flex-shrink-0 flex justify-between items-center border-b border-brand-cyan/20 pb-4 mb-4">
                    <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">
                        All Room Expenses
                    </h2>
                    <input 
                        type="text"
                        placeholder="Search by name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-4 py-2 bg-brand-gray/70 border border-brand-cyan/20 rounded-md focus:outline-none transition-all duration-300 input-glow"
                    />
                </div>

                <div className="flex-grow overflow-y-auto pr-4">
                    {filteredExpenses.length > 0 ? (
                        <table className="w-full text-left table-scanner-effect">
                            <thead className="border-b-2 border-brand-cyan/40 sticky top-0 bg-brand-dark/80 backdrop-blur-sm">
                                <tr>
                                    <th className="p-3 text-brand-cyan tracking-wider">Date & Time</th>
                                    <th className="p-3 text-brand-cyan tracking-wider">Name</th>
                                    <th className="p-3 text-brand-cyan tracking-wider text-right">Amount</th>
                                    <th className="p-3 text-brand-cyan tracking-wider text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredExpenses.map(exp => (
                                    <tr key={exp.id} className="border-b border-gray-700/50">
                                        <td className="p-3 font-mono text-sm text-gray-400">{formatDateTime(exp.timestamp)}</td>
                                        <td className="p-3 font-semibold">{exp.name}</td>
                                        <td className="p-3 text-right text-brand-gold font-semibold">${exp.amount.toFixed(2)}</td>
                                        <td className="p-3 text-center">
                                            <div className="flex justify-center space-x-4">
                                                <button onClick={() => onEdit(exp)} className="text-gray-400 hover:text-brand-cyan transition-colors"><EditIcon /></button>
                                                <button onClick={() => onDelete(exp.id)} className="text-gray-400 hover:text-red-400 transition-colors"><DeleteIcon /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="text-center text-gray-500 py-10">No room expenses found.</p>
                    )}
                </div>

                <div className="mt-8 flex justify-end flex-shrink-0">
                    <button onClick={onClose} className="py-2 px-6 bg-gradient-to-r from-brand-cyan to-brand-purple text-white font-bold rounded-full hover:shadow-lg hover:shadow-brand-cyan/30 transform hover:scale-105 transition-all duration-300">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AllExpensesModal;