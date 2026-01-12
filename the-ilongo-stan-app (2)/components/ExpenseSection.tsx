
import React, { useState } from 'react';
import { LodgeData, Expense, PaymentMethod, User } from '../types';
import AllExpensesModal from './AllExpensesModal'; // Assuming a generic AllExpensesModal can be used
import { EditIcon, DeleteIcon } from './Icons';
import AllKitchenExpensesModal from './AllKitchenExpensesModal';
import { useLanguage } from '../contexts/LanguageContext';

interface ExpenseSectionProps {
  category: 'room' | 'kitchen';
  expenses: Expense[];
  setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
  currentUser: User;
}

const ExpenseSection: React.FC<ExpenseSectionProps> = ({ category, expenses, setLodgeData, currentUser }) => {
  const { t } = useLanguage();
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expensePaymentMethod, setExpensePaymentMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isAllExpensesModalOpen, setIsAllExpensesModalOpen] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const expenseKey = category === 'room' ? 'roomExpenses' : 'kitchenExpenses';
  const todaysExpenses = expenses.filter(e => e.timestamp.startsWith(today));

  const handleAddOrUpdateExpense = () => {
    if (!expenseName.trim() || !expenseAmount) return;
    const amount = parseFloat(expenseAmount);
    if (isNaN(amount) || amount <= 0) return;

    if (editingExpense) { // Update
      setLodgeData(prev => ({
        ...prev,
        [expenseKey]: prev[expenseKey].map(exp => 
          exp.id === editingExpense.id ? { ...exp, name: expenseName, amount, paymentMethod: expensePaymentMethod } : exp
        )
      }));
    } else { // Add new
      const newExpense: Expense = {
        id: `exp-${category}-${Date.now()}`,
        name: expenseName,
        amount,
        category,
        timestamp: new Date().toISOString(),
        paymentMethod: expensePaymentMethod,
        recordedById: currentUser.id,
        recordedByName: currentUser.displayName || currentUser.name,
      };
      setLodgeData(prev => ({
        ...prev,
        [expenseKey]: [...prev[expenseKey], newExpense],
      }));
    }

    setExpenseName('');
    setExpenseAmount('');
    setEditingExpense(null);
    setExpensePaymentMethod(PaymentMethod.Cash);
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseName(expense.name);
    setExpenseAmount(expense.amount.toString());
    setExpensePaymentMethod(expense.paymentMethod);
  };

  const handleDeleteExpense = (expenseId: string) => {
    setLodgeData(prev => ({
      ...prev,
      [expenseKey]: prev[expenseKey].filter(exp => exp.id !== expenseId),
    }));
  };

  const ModalComponent = category === 'room' ? AllExpensesModal : AllKitchenExpensesModal;

  return (
    <>
      {isAllExpensesModalOpen && (
        <ModalComponent
          expenses={expenses}
          onClose={() => setIsAllExpensesModalOpen(false)}
          onEdit={(expense) => {
            handleEditExpense(expense);
            setIsAllExpensesModalOpen(false);
          }}
          onDelete={handleDeleteExpense}
        />
      )}
      <div className="p-6 rounded-lg panel-glass">
        <h4 className="text-xl font-semibold mb-4 text-brand-gold text-glow-gold">
            {editingExpense 
                ? (category === 'room' ? t('edit_room_expense') : t('edit_kitchen_expense')) 
                : (category === 'room' ? t('add_room_expense') : t('add_kitchen_expense'))}
        </h4>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('expense_name')}</label>
            <input type="text" value={expenseName} onChange={e => setExpenseName(e.target.value)} className="w-full px-4 py-3 input-glow" placeholder={t('expense_placeholder')} />
          </div>
           <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('amount')}</label>
                    <input type="number" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} className="w-full px-4 py-3 input-glow" placeholder="0.00" />
                </div>
                 <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('payment_label')}</label>
                    <select value={expensePaymentMethod} onChange={e => setExpensePaymentMethod(e.target.value as PaymentMethod.Cash | PaymentMethod.Mobile)} className="w-full px-4 py-3 input-glow">
                        <option value={PaymentMethod.Cash}>{t('cash')}</option>
                        <option value={PaymentMethod.Mobile}>{t('mobile')}</option>
                    </select>
                </div>
           </div>
          <div className="flex space-x-2 pt-2">
            <button onClick={handleAddOrUpdateExpense} className="w-full py-3 px-4 font-bold rounded-md holographic-button">
              {editingExpense ? t('update_expense_btn') : t('add_expense_btn')}
            </button>
            {editingExpense && (
              <button onClick={() => { setEditingExpense(null); setExpenseName(''); setExpenseAmount(''); }} className="py-3 px-4 font-bold rounded-md liquid-crystal-button">
                {t('cancel')}
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="p-6 rounded-lg panel-glass">
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-xl font-semibold text-brand-gold text-glow-gold">{category === 'room' ? t('todays_room_expenses') : t('todays_kitchen_expenses')}</h4>
          <button
            onClick={() => setIsAllExpensesModalOpen(true)}
            className="text-sm font-semibold text-brand-cyan hover:text-white hover:underline transition-colors"
          >
            {t('view_all')}
          </button>
        </div>
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {todaysExpenses.length > 0 ? (
            todaysExpenses.map(exp => (
              <div key={exp.id} className="flex justify-between items-center bg-brand-dark/50 p-3 rounded-md">
                <div>
                  <p className="font-semibold text-gray-200">{exp.name}</p>
                  <p className="text-sm text-red-400 font-mono">${exp.amount.toFixed(2)} <span className="text-gray-500">- {exp.paymentMethod}</span></p>
                </div>
                <div className="flex space-x-3">
                  <button onClick={() => handleEditExpense(exp)} className="text-gray-400 hover:text-brand-cyan transition-colors"><EditIcon /></button>
                  <button onClick={() => handleDeleteExpense(exp.id)} className="text-gray-400 hover:text-red-400 transition-colors"><DeleteIcon /></button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-center py-4">{category === 'room' ? t('no_room_expenses_today') : t('no_kitchen_expenses_today')}</p>
          )}
        </div>
      </div>
    </>
  );
};

export default ExpenseSection;
