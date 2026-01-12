import React, { useState, useMemo } from 'react';
import { Sale, PaymentMethod } from '../types';

interface SettlePaymentModalProps {
  sale: Sale;
  onClose: () => void;
  onConfirm: (saleId: string, finalPaymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile, customerName?: string) => void;
}

const SettlePaymentModal: React.FC<SettlePaymentModalProps> = ({ sale, onClose, onConfirm }) => {
  const [finalPaymentMethod, setFinalPaymentMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);
  const [customerName, setCustomerName] = useState(sale.customerName || '');
  const [error, setError] = useState('');

  const outstandingAmount = useMemo(() => {
    return sale.price - (sale.partialAmountPaid || 0);
  }, [sale]);

  const handleSubmit = () => {
    setError('');
    if (finalPaymentMethod === PaymentMethod.Mobile && !customerName.trim()) {
      setError('Customer name is required for mobile payment.');
      return;
    }
    onConfirm(sale.id, finalPaymentMethod, customerName);
  };
  
  const subOptionButtonClass = (isActive: boolean) =>
    `py-3 px-4 text-sm font-bold rounded-md w-full liquid-crystal-button ${
      isActive ? 'active' : ''
    }`;


  return (
    <div className="fixed inset-0 bg-brand-dark/50 backdrop-blur-md flex items-center justify-center z-50">
      <div className="w-full max-w-lg p-8 rounded-xl panel-glass">
        <h2 className="text-3xl font-bold text-green-400 font-serif mb-2">Settle Payment</h2>
        <p className="text-lg text-gray-300 mb-6 border-b border-green-500/20 pb-4">For Room: <span className="font-bold text-white">{sale.itemName}</span></p>
        
        <div className="space-y-6">
            <div className="text-center p-4 bg-brand-dark/50 rounded-lg border border-green-500/30">
                <p className="text-sm font-bold text-gray-400 tracking-wider">OUTSTANDING AMOUNT</p>
                <p className="text-5xl font-black text-green-400 font-sans">${outstandingAmount.toFixed(2)}</p>
                {sale.partialAmountPaid && <p className="text-xs text-gray-500 mt-1">(${(sale.partialAmountPaid).toFixed(2)} was paid previously)</p>}
            </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-3 tracking-wider text-center">Select Payment Method</label>
            <div className="grid grid-cols-2 gap-4">
               <button onClick={() => setFinalPaymentMethod(PaymentMethod.Cash)} className={subOptionButtonClass(finalPaymentMethod === PaymentMethod.Cash)}>Cash</button>
               <button onClick={() => setFinalPaymentMethod(PaymentMethod.Mobile)} className={subOptionButtonClass(finalPaymentMethod === PaymentMethod.Mobile)}>Mobile</button>
            </div>
          </div>

          {finalPaymentMethod === PaymentMethod.Mobile && (
            <div>
              <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Customer Name (for Mobile Payment)</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
                placeholder="Enter name from payment"
              />
            </div>
          )}
        </div>
        
        {error && <p className="text-sm text-red-400 mt-4 text-center">{error}</p>}

        <div className="mt-8 flex justify-end space-x-4">
          <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            Cancel
          </button>
          <button onClick={handleSubmit} className="py-2 px-6 font-bold rounded-full holographic-button-green">
            Confirm Payment
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettlePaymentModal;