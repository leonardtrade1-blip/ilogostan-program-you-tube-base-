
import React, { useState, useMemo } from 'react';
import { LodgeData, InventoryItem, PaymentMethod, Sale, Expense, SaleStatus, User } from '../types';
import EditKitchenSaleModal from './EditKitchenSaleModal';
import AllKitchenExpensesModal from './AllKitchenExpensesModal';
import AllKitchenSalesModal from './AllKitchenSalesModal';
import ClearKitchenPendingModal from './ClearKitchenPendingModal';
import { EditIcon, DeleteIcon } from './Icons';
import ConfirmationModal from './ConfirmationModal';
import ExpenseSection from './ExpenseSection';
import AnimatedListItem from './shared/AnimatedListItem';
import EmptyState from './shared/EmptyState';
import { useLanguage } from '../contexts/LanguageContext';

interface KitchenManagementProps {
  lodgeData: LodgeData;
  setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
  currentUser: User;
}

const KitchenManagement: React.FC<KitchenManagementProps> = ({ lodgeData, setLodgeData, currentUser }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'sales' | 'inventory'>('sales');
  
  // Sales State
  const [selectedItemName, setSelectedItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [salePaymentMethod, setSalePaymentMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
  const [saleCustomerName, setSaleCustomerName] = useState('');
  const [saleError, setSaleError] = useState('');
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [isAllSalesModalOpen, setIsAllSalesModalOpen] = useState(false);
  const [clearingPendingSale, setClearingPendingSale] = useState<Sale | null>(null);

  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });
  const [stockToAdd, setStockToAdd] = useState<Record<string, string>>({});
  
  const currentKitchenSales = lodgeData.kitchenSales;

  // Derived values for sales form
  const selectedItem = useMemo(() => lodgeData.inventory.find(item => item.name === selectedItemName), [selectedItemName, lodgeData.inventory]);
  const availableStock = selectedItem ? (selectedItem.stock + selectedItem.input) - selectedItem.output : 0;
  const totalSalePrice = selectedItem ? selectedItem.price * (parseInt(quantity) || 0) : 0;

  // Sale Handlers
  const handleAddSale = (e: React.FormEvent) => {
    e.preventDefault();
    setSaleError('');

    if (!selectedItem) {
        setSaleError(t('error_select_item'));
        return;
    }
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
        setSaleError(t('error_valid_quantity'));
        return;
    }

    const currentStock = (selectedItem.stock + selectedItem.input) - selectedItem.output;
    if (qty > currentStock) {
        setSaleError(`${t('error_not_enough_stock')} (${currentStock})`);
        return;
    }

    const newSale: Sale = {
        id: `ksale-${Date.now()}`,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        price: selectedItem.price * qty,
        quantity: qty,
        paymentMethod: salePaymentMethod,
        customerName: salePaymentMethod !== PaymentMethod.Cash ? saleCustomerName : undefined,
        saleTimestamp: new Date().toISOString(),
        status: salePaymentMethod === PaymentMethod.Pending ? SaleStatus.Active : SaleStatus.CheckedOut,
        recordedById: currentUser.id,
        recordedByName: currentUser.displayName || currentUser.name,
    };

    setLodgeData(prev => ({
        ...prev,
        kitchenSales: [...prev.kitchenSales, newSale],
        inventory: prev.inventory.map(invItem => 
            invItem.id === selectedItem.id 
            ? { ...invItem, output: invItem.output + qty } 
            : invItem
        )
    }));

    setSelectedItemName('');
    setQuantity('1');
    setSalePaymentMethod(PaymentMethod.Cash);
    setSaleCustomerName('');
  };

  const handleUpdateKitchenSale = (updatedSale: Sale) => {
    const originalSale = lodgeData.kitchenSales.find(s => s.id === updatedSale.id);
    if (!originalSale || !originalSale.quantity || !updatedSale.quantity) {
        setEditingSale(null);
        return;
    }

    const quantityDifference = updatedSale.quantity - originalSale.quantity;

    setLodgeData(prev => ({
        ...prev,
        kitchenSales: prev.kitchenSales.map(s => s.id === updatedSale.id ? updatedSale : s),
        inventory: prev.inventory.map(invItem => 
            invItem.id === updatedSale.itemId
            ? { ...invItem, output: invItem.output + quantityDifference }
            : invItem
        )
    }));
    setEditingSale(null);
  };

  const handleDeleteKitchenSale = (saleId: string) => {
    setConfirmModal({
      isOpen: true,
      title: t('delete'),
      message: 'Are you sure you want to delete this sale? This will return the items to inventory.',
      onConfirm: () => {
        const saleToDelete = lodgeData.kitchenSales.find(s => s.id === saleId);
        if (!saleToDelete || !saleToDelete.quantity || !saleToDelete.itemId) return;

        setLodgeData(prev => ({
            ...prev, 
            kitchenSales: prev.kitchenSales.filter(s => s.id !== saleId),
            inventory: prev.inventory.map(invItem => 
                invItem.id === saleToDelete.itemId
                ? { ...invItem, output: Math.max(0, invItem.output - saleToDelete.quantity!) }
                : invItem
            )
        }));
      }
    });
  };
  
  const handleClearPendingKitchenSale = (saleId: string, finalPaymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile, customerName?: string) => {
    setLodgeData(prev => ({
        ...prev,
        kitchenSales: prev.kitchenSales.map(sale =>
            sale.id === saleId
                ? { ...sale, paymentMethod: finalPaymentMethod, customerName: customerName || sale.customerName, status: SaleStatus.CheckedOut }
                : sale
        )
    }));
    setClearingPendingSale(null);
  };

  const handleStockToAddChange = (itemId: string, value: string) => {
    setStockToAdd(prev => ({ ...prev, [itemId]: value }));
  };

  const handleAddStock = (itemId: string) => {
      const amountToAddStr = stockToAdd[itemId];
      if (!amountToAddStr) return;

      const amountToAdd = parseInt(amountToAddStr, 10);
      if (isNaN(amountToAdd) || amountToAdd <= 0) return;

      setLodgeData(prev => ({
          ...prev,
          inventory: prev.inventory.map(item =>
              item.id === itemId ? { ...item, input: item.input + amountToAdd } : item
          )
      }));
      
      handleStockToAddChange(itemId, '');
  };

  const handleInventoryChange = (id: string, field: 'stock' | 'input' | 'output', valueStr: string) => {
    const value = valueStr === '' ? 0 : parseInt(valueStr, 10);
    if (isNaN(value)) return;

    setLodgeData(prev => ({
      ...prev,
      inventory: prev.inventory.map(item =>
        item.id === id ? { ...item, [field]: value < 0 ? 0 : value } : item
      )
    }));
  };
  
  const handleFinalizeInventory = () => {
    setConfirmModal({
      isOpen: true,
      title: t('finalize_daily_inventory'),
      message: t('finalize_inventory_confirm'),
      onConfirm: () => {
        setLodgeData(prev => ({
          ...prev,
          inventory: prev.inventory.map(item => ({
            ...item,
            stock: (item.stock + item.input) - item.output,
            input: 0,
            output: 0,
          }))
        }));
      }
    })
  };

  const getTabClass = (tabName: 'sales' | 'inventory') => {
    return `relative py-3 px-6 font-bold tracking-wider text-lg transition-all duration-300 outline-none transform hover:-translate-y-1 ${
      activeTab === tabName 
        ? 'text-brand-cyan text-glow-cyan' 
        : 'text-gray-500 hover:text-gray-200'
    }`;
  };

  return (
    <div>
       <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
      >
        <p>{confirmModal.message}</p>
      </ConfirmationModal>

       <div className="flex border-b-2 border-white/10 mb-4">
        <button onClick={() => setActiveTab('sales')} className={getTabClass('sales')}>
          {t('sales_expenses')}
          {activeTab === 'sales' && <span className="absolute bottom-[-2px] left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent rounded-t-full shadow-[0_0_15px_2px] shadow-brand-cyan blur-[2px]"></span>}
        </button>
        <button onClick={() => setActiveTab('inventory')} className={getTabClass('inventory')}>
          {t('inventory_tracking')}
          {activeTab === 'inventory' && <span className="absolute bottom-[-2px] left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent rounded-t-full shadow-[0_0_15px_2px] shadow-brand-cyan blur-[2px]"></span>}
        </button>
      </div>

      {activeTab === 'sales' ? (
        <div className="space-y-8">
          {editingSale && <EditKitchenSaleModal sale={editingSale} inventory={lodgeData.inventory} onClose={() => setEditingSale(null)} onConfirm={handleUpdateKitchenSale} />}
          {isAllSalesModalOpen && <AllKitchenSalesModal sales={lodgeData.kitchenSales} onClose={() => setIsAllSalesModalOpen(false)} onEdit={setEditingSale} onDelete={handleDeleteKitchenSale} onClearPending={setClearingPendingSale} />}
          {clearingPendingSale && <ClearKitchenPendingModal sale={clearingPendingSale} onClose={() => setClearingPendingSale(null)} onConfirm={handleClearPendingKitchenSale} />}

          <h3 className="text-2xl font-semibold text-brand-cyan font-sans text-glow-cyan">{t('kitchen_sales_expenses')}</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            <div className="space-y-4">
              <form onSubmit={handleAddSale} className="p-6 rounded-lg panel-glass">
                <h4 className="text-xl font-semibold mb-4 text-brand-gold text-glow-gold">{t('record_sale')}</h4>
                <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-2">
                             <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('item')}</label>
                            <input list="kitchen-items" type="text" value={selectedItemName} onChange={e => setSelectedItemName(e.target.value)} placeholder="Type to search..." className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"/>
                            <datalist id="kitchen-items">
                                {lodgeData.inventory.map(item => <option key={item.id} value={item.name} />)}
                            </datalist>
                        </div>
                        <div>
                             <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('quantity')}</label>
                            <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} min="1" className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"/>
                        </div>
                    </div>
                    {selectedItem && (
                        <div className="p-3 bg-brand-dark/50 rounded-md text-center">
                            <p className="text-gray-400 text-sm">{t('unit_price')}: ${selectedItem.price.toFixed(2)} | {t('stock')}: {availableStock}</p>
                            <p className="font-bold text-lg">{t('total')}: <span className="text-brand-gold text-glow-gold">${totalSalePrice.toFixed(2)}</span></p>
                        </div>
                    )}
                    <select value={salePaymentMethod} onChange={e => setSalePaymentMethod(e.target.value as PaymentMethod)} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow appearance-none">
                      <option value={PaymentMethod.Cash}>Cash</option>
                      <option value={PaymentMethod.Mobile}>Mobile</option>
                      <option value={PaymentMethod.Pending}>Pending</option>
                    </select>
                    {salePaymentMethod !== PaymentMethod.Cash && (
                        <input type="text" value={saleCustomerName} onChange={e => setSaleCustomerName(e.target.value)} placeholder={t('enter_customer_name')} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"/>
                    )}
                    {saleError && <p className="text-sm text-red-400 text-center">{saleError}</p>}
                    <button type="submit" className="w-full py-3 px-4 font-bold rounded-md holographic-button">
                      {t('add_sale')}
                    </button>
                </div>
              </form>
              <div className="p-4 rounded-lg panel-glass max-h-64 overflow-y-auto">
                <div className="flex justify-between items-center mb-3">
                    <h4 className="text-lg font-semibold text-brand-gold">{t('current_bd_sales')}</h4>
                    <button onClick={() => setIsAllSalesModalOpen(true)} className="text-sm font-semibold text-brand-cyan hover:text-white hover:underline transition-colors">{t('view_all')}</button>
                </div>
                {currentKitchenSales.length > 0 ? (
                    currentKitchenSales.map((s, index) => (
                      <AnimatedListItem key={s.id} index={index}>
                        <div className={`flex justify-between items-center bg-brand-dark/50 p-3 rounded-md mb-2 ${s.paymentMethod === PaymentMethod.Pending ? 'border-l-4 border-amber-500' : ''}`}>
                            <div>
                            <p className="font-semibold">{s.quantity}x {s.itemName} {s.customerName ? `(${s.customerName})` : ''}</p>
                            <p className={`text-sm font-bold ${s.paymentMethod === PaymentMethod.Pending ? 'text-amber-400' : 'text-gray-400'}`}>{s.paymentMethod}</p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <p className="font-bold text-brand-gold text-glow-gold">${s.price.toFixed(2)}</p>
                                {s.paymentMethod === PaymentMethod.Pending && (
                                    <button onClick={() => setClearingPendingSale(s)} className="bg-amber-500/80 text-white px-3 py-1 text-xs rounded-lg hover:bg-amber-500 transition-all transform hover:scale-105">
                                        Clear
                                    </button>
                                )}
                                <button onClick={() => setEditingSale(s)} className="text-gray-400 hover:text-brand-cyan transition-colors"><EditIcon /></button>
                                <button onClick={() => handleDeleteKitchenSale(s.id)} className="text-gray-400 hover:text-red-400 transition-colors"><DeleteIcon /></button>
                            </div>
                        </div>
                      </AnimatedListItem>
                    ))
                ) : <EmptyState title="No Kitchen Sales" message={t('no_kitchen_sales')} />}
              </div>
            </div>

            <ExpenseSection 
              category="kitchen"
              expenses={lodgeData.kitchenExpenses}
              setLodgeData={setLodgeData}
              currentUser={currentUser}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-2xl font-semibold text-brand-cyan font-sans text-glow-cyan">{t('kitchen_inventory')}</h3>
                <button onClick={handleFinalizeInventory} className="holographic-button-red font-bold py-2 px-5 rounded-md">
                    {t('finalize_daily_inventory')}
                </button>
            </div>
          <div className="overflow-x-auto panel-glass p-4 rounded-lg">
            <table className="w-full text-left">
              <thead className="border-b-2 border-brand-cyan/40">
                <tr>
                  <th className="p-3 text-brand-cyan tracking-wider w-1/4">{t('product_price')}</th>
                  <th className="p-3 text-center text-brand-cyan tracking-wider w-1/6">{t('existing_stock')}</th>
                  <th className="p-3 text-center text-brand-cyan tracking-wider w-1/4">{t('input_today')}</th>
                  <th className="p-3 text-center text-brand-cyan tracking-wider w-1/6">{t('output_sold')}</th>
                  <th className="p-3 text-center font-bold text-amber-300 tracking-wider text-glow-gold w-1/6">{t('current_supply')}</th>
                </tr>
              </thead>
              <tbody className="table-scanner-effect">
                {lodgeData.inventory.map(item => {
                  const currentSupply = (item.stock + item.input) - item.output;
                  const isLowStock = currentSupply < lodgeData.settings.lowStockThreshold;
                  return (
                    <tr key={item.id} className={`border-b border-gray-700/50 transition-colors ${isLowStock ? 'bg-red-900/10 border-l-4 border-red-500' : ''}`}>
                      <td className="p-3">
                        <p className="font-bold text-white">{item.name}</p>
                        <p className="font-mono text-xs text-brand-gold">${item.price.toFixed(2)}</p>
                      </td>
                      <td className="p-2 text-center">
                        <input type="number" value={item.stock} onChange={e => handleInventoryChange(item.id, 'stock', e.target.value)} className="w-20 bg-brand-dark/50 border border-white/10 rounded-md text-center transition-all duration-300 input-glow p-2" />
                      </td>
                      <td className="p-2">
                        <div className="flex items-center justify-center gap-2">
                            <input 
                                type="number" 
                                value={item.input} 
                                onChange={e => handleInventoryChange(item.id, 'input', e.target.value)} 
                                className="w-16 bg-brand-dark/50 border border-white/10 rounded-md text-center transition-all duration-300 input-glow p-2" 
                            />
                            <div className="flex flex-col gap-1">
                                <input 
                                    type="number"
                                    value={stockToAdd[item.id] || ''}
                                    onChange={(e) => handleStockToAddChange(item.id, e.target.value)}
                                    className="w-16 bg-brand-gray/30 border border-white/5 rounded text-center text-xs p-1"
                                    placeholder="+Qty"
                                />
                                <button
                                    onClick={() => handleAddStock(item.id)}
                                    className="bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30 text-[10px] py-1 px-2 rounded font-black uppercase hover:bg-brand-cyan hover:text-brand-dark transition-all disabled:opacity-30"
                                    disabled={!stockToAdd[item.id] || parseInt(stockToAdd[item.id], 10) <= 0}
                                >
                                    {t('add')}
                                </button>
                            </div>
                        </div>
                      </td>
                      <td className="p-2 text-center">
                        <input type="number" value={item.output} onChange={e => handleInventoryChange(item.id, 'output', e.target.value)} className="w-20 bg-brand-dark/50 border border-white/10 rounded-md text-center transition-all duration-300 input-glow p-2" />
                      </td>
                      <td className={`p-3 text-center`}>
                        <p className={`text-2xl font-black font-sans ${isLowStock ? 'text-red-500 data-glow-negative' : 'text-brand-gold text-glow-gold'}`}>
                            {currentSupply}
                        </p>
                        <p className="text-[9px] text-gray-500 font-bold uppercase mt-1">Available</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default KitchenManagement;
