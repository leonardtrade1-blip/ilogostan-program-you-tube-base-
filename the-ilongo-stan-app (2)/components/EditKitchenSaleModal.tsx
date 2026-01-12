import React, { useState, useMemo } from 'react';
import { Sale, PaymentMethod, InventoryItem, SaleStatus } from '../types';

interface EditKitchenSaleModalProps {
  sale: Sale;
  inventory: InventoryItem[];
  onClose: () => void;
  onConfirm: (updatedSale: Sale) => void;
}

const EditKitchenSaleModal: React.FC<EditKitchenSaleModalProps> = ({ sale, inventory, onClose, onConfirm }) => {
  const [quantity, setQuantity] = useState(sale.quantity?.toString() || '1');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(sale.paymentMethod);
  const [customerName, setCustomerName] = useState(sale.customerName || '');
  const [error, setError] = useState('');
  
  const inventoryItem = useMemo(() => inventory.find(i => i.id === sale.itemId), [sale.itemId, inventory]);
  const unitPrice = inventoryItem?.price || 0;
  
  const maxEditableQuantity = useMemo(() => {
      if (!inventoryItem) return 0;
      const currentStock = (inventoryItem.stock + inventoryItem.input) - inventoryItem.output;
      return currentStock + (sale.quantity || 0);
  }, [inventoryItem, sale.quantity]);

  const newTotal = unitPrice * (parseInt(quantity) || 0);

  const handleSubmit = () => {
    setError('');
    const qty = parseInt(quantity);

    if (isNaN(qty) || qty < 0) {
      setError('Please enter a valid quantity.');
      return;
    }
    
    if (qty > maxEditableQuantity) {
        setError(`Not enough stock. Maximum quantity you can set is ${maxEditableQuantity}.`);
        return;
    }

    if (paymentMethod !== PaymentMethod.Cash && !customerName.trim()) {
        setError('Customer name is required for this payment method.');
        return;
    }

    const updatedSale: Sale = {
      ...sale,
      quantity: qty,
      price: unitPrice * qty,
      paymentMethod,
      customerName: paymentMethod !== PaymentMethod.Cash ? customerName : undefined,
      status: paymentMethod === PaymentMethod.Pending ? SaleStatus.Active : SaleStatus.CheckedOut,
    };
    onConfirm(updatedSale);
  };

  if (!inventoryItem) {
      return (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop">
                <h2 className="text-2xl font-bold text-red-400 font-serif mb-6">Error</h2>
                <p>Could not find the inventory item for this sale. It may have been deleted.</p>
                <div className="mt-8 flex justify-end">
                    <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button-red">Close</button>
                </div>
            </div>
         </div>
      );
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop">
        <h2 className="text-3xl font-bold text-brand-gold font-serif mb-2 text-glow-gold">Edit Kitchen Sale</h2>
        <p className="text-lg text-gray-300 mb-6 border-b border-white/10 pb-4">
            {sale.itemName} <span className="text-sm text-gray-500">(Unit Price: ${unitPrice.toFixed(2)})</span>
        </p>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Quantity</label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
              min="0"
            />
             <p className="text-xs text-gray-500 mt-1">Maximum available for this sale: {maxEditableQuantity}</p>
          </div>
           <div className="p-3 bg-brand-dark/50 rounded-md text-center">
                <p className="font-bold text-lg">New Total: <span className="text-brand-gold text-glow-gold">${newTotal.toFixed(2)}</span></p>
            </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow appearance-none"
            >
              <option value={PaymentMethod.Cash}>Cash</option>
              <option value={PaymentMethod.Mobile}>Mobile</option>
              <option value={PaymentMethod.Pending}>Pending</option>
            </select>
          </div>
          {paymentMethod !== PaymentMethod.Cash && (
            <div>
              <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
              />
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-400 mt-4 text-center">{error}</p>}

        <div className="mt-8 flex justify-end space-x-4">
          <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            Cancel
          </button>
          <button onClick={handleSubmit} className="py-2 px-6 font-bold rounded-full holographic-button">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditKitchenSaleModal;