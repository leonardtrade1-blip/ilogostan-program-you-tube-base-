import React, { useState, useMemo } from 'react';
import { Sale, PaymentMethod } from '../types';

interface ClearPendingModalProps {
  sale: Sale;
  onClose: () => void;
  onConfirm: (
    saleId: string, 
    finalPaymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile, 
    isFullSettlement: boolean,
    amountPaidNow: number,
    customerName?: string
  ) => void;
}

const ClearPendingModal: React.FC<ClearPendingModalProps> = ({ sale, onClose, onConfirm }) => {
  const [settlementType, setSettlementType] = useState<'full' | 'partial'>('full');
  const [finalPaymentMethod, setFinalPaymentMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);
  const [partialInput, setPartialInput] = useState('');
  const [customerName, setCustomerName] = useState(sale.customerName || '');
  const [error, setError] = useState('');

  const outstandingAmount = useMemo(() => {
    return sale.price - (sale.partialAmountPaid || 0);
  }, [sale]);

  const handleSubmit = () => {
    setError('');
    const isFull = settlementType === 'full';
    const amount = isFull ? outstandingAmount : parseFloat(partialInput);

    if (!isFull && (isNaN(amount) || amount <= 0)) {
        setError('INPUT_ERROR: Invalid currency format.');
        return;
    }

    if (!isFull && amount >= outstandingAmount) {
        setError('LOGIC_CONFLICT: Partial payment exceeds total. Select "Full Settlement".');
        return;
    }

    if (finalPaymentMethod === PaymentMethod.Mobile && !customerName.trim()) {
      setError('SECURITY_NOTICE: Identity verification required for mobile link.');
      return;
    }

    onConfirm(sale.id, finalPaymentMethod, isFull, amount, customerName);
  };
  
  const toggleClass = (isActive: boolean) =>
    `py-3 px-4 text-[10px] font-black uppercase tracking-widest rounded-lg w-full transition-all border ${
      isActive 
        ? 'bg-brand-cyan text-brand-dark border-brand-cyan shadow-[0_0_15px_rgba(0,246,255,0.4)]' 
        : 'bg-brand-dark/50 text-gray-500 border-white/10 hover:border-brand-cyan/40'
    }`;

  const amberToggleClass = (isActive: boolean) =>
    `py-3 px-4 text-[10px] font-black uppercase tracking-widest rounded-lg w-full transition-all border ${
      isActive 
        ? 'bg-amber-500 text-brand-dark border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.4)]' 
        : 'bg-brand-dark/50 text-gray-500 border-white/10 hover:border-amber-500/40'
    }`;

  return (
    <div className="fixed inset-0 bg-brand-dark/95 backdrop-blur-xl flex items-center justify-center z-[100] p-4">
      <div className="w-full max-w-lg p-10 rounded-3xl panel-glass border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.9)] animate-fade-in-scale relative overflow-hidden">
        {/* Futuristic Scanning line */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent animate-scan-light opacity-50"></div>

        <h2 className="text-3xl font-black text-brand-gold font-serif mb-1 text-glow-gold uppercase tracking-tighter">Settlement Module</h2>
        <p className="text-[10px] font-black text-gray-500 mb-8 uppercase tracking-[0.4em] border-b border-white/5 pb-4">
            Authorized Transfer Request // Room: <span className="text-white">{sale.itemName}</span>
        </p>
        
        <div className="space-y-8">
            {/* Status Panel */}
            <div className="text-center p-8 bg-brand-dark/80 rounded-2xl border border-brand-cyan/20 shadow-inner relative group">
                <p className="text-[10px] font-black text-brand-cyan/50 tracking-[0.5em] uppercase mb-2">Total Outstanding</p>
                <p className="text-6xl font-black text-white font-sans tracking-tighter">
                    <span className="text-brand-cyan text-3xl mr-1">$</span>{outstandingAmount.toFixed(2)}
                </p>
                {sale.partialAmountPaid ? (
                    <div className="mt-5 pt-5 border-t border-white/5 flex justify-center gap-6">
                        <div className="text-center">
                            <p className="text-[8px] text-gray-500 uppercase font-black tracking-widest">Base Rate</p>
                            <p className="text-xs text-gray-400 font-mono">${sale.price.toFixed(2)}</p>
                        </div>
                        <div className="text-center">
                            <p className="text-[8px] text-gray-500 uppercase font-black tracking-widest">Paid Already</p>
                            <p className="text-xs text-brand-gold font-mono">${sale.partialAmountPaid.toFixed(2)}</p>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Action Strategy */}
            <div className="space-y-3">
                <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block text-center">Settlement Mode</label>
                <div className="grid grid-cols-2 gap-4">
                   <button onClick={() => setSettlementType('full')} className={toggleClass(settlementType === 'full')}>Final Closure</button>
                   <button onClick={() => setSettlementType('partial')} className={toggleClass(settlementType === 'partial')}>Partial Credit</button>
                </div>
            </div>

            {/* Conditional Input */}
            {settlementType === 'partial' && (
                <div className="animate-fade-in-down">
                    <label className="text-[9px] font-black text-brand-cyan uppercase tracking-[0.3em] block mb-2">Amount to Process</label>
                    <div className="relative">
                        <input
                            type="number"
                            value={partialInput}
                            onChange={(e) => setPartialInput(e.target.value)}
                            className="w-full px-5 py-4 bg-brand-dark/50 border border-brand-cyan/20 rounded-xl input-glow text-3xl font-black text-white placeholder-gray-800"
                            placeholder="0.00"
                            autoFocus
                        />
                        <div className="absolute right-4 top-5 text-brand-cyan/20 font-black">USD</div>
                    </div>
                </div>
            )}

            {/* Payment Link */}
            <div className="space-y-3">
                <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block text-center">Transfer Protocol</label>
                <div className="grid grid-cols-2 gap-4">
                   <button onClick={() => setFinalPaymentMethod(PaymentMethod.Cash)} className={amberToggleClass(finalPaymentMethod === PaymentMethod.Cash)}>Cash Vault</button>
                   <button onClick={() => setFinalPaymentMethod(PaymentMethod.Mobile)} className={amberToggleClass(finalPaymentMethod === PaymentMethod.Mobile)}>Mobile Link</button>
                </div>
            </div>

            {/* Authorized Payer */}
            <div>
              <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block mb-2">Client Identification</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-3 bg-brand-dark/50 border border-white/5 rounded-lg input-glow text-sm font-bold text-white uppercase tracking-wider"
                placeholder="Name of Payer"
              />
            </div>
        </div>
        
        {error && <p className="text-[10px] text-red-500 font-black mt-8 text-center animate-pulse uppercase tracking-wider">{error}</p>}

        <div className="mt-10 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 border border-white/5 text-gray-500 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-white/5 transition-all">
            Cancel
          </button>
          <button onClick={handleSubmit} className="flex-[2] py-4 font-black text-[10px] uppercase tracking-[0.2em] rounded-xl holographic-button text-brand-dark shadow-2xl">
            Authorize Payment
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClearPendingModal;