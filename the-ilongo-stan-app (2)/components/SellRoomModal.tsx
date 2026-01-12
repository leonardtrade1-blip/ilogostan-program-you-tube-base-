import React, { useState, useMemo, useEffect } from 'react';
import { Room, PaymentMethod, Booking } from '../types';

interface SellRoomModalProps {
  room: Room;
  onClose: () => void;
  onConfirm: (details: {
    room: Room,
    paymentMethod: PaymentMethod,
    customerName?: string,
    partialDetails?: { amount: number; method: PaymentMethod.Cash | PaymentMethod.Mobile },
    booking?: Booking,
    finalPrice: number,
  }) => void;
  booking?: Booking;
}

const SellRoomModal: React.FC<SellRoomModalProps> = ({ room, onClose, onConfirm, booking }) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
  const [customerName, setCustomerName] = useState(booking?.customerName || '');
  const [error, setError] = useState('');

  const isMultiDayBooking = booking && booking.checkInDate && booking.checkOutDate;

  const { numberOfNights, totalForStay } = useMemo(() => {
    if (!isMultiDayBooking) return { numberOfNights: 1, totalForStay: room.price };
      const start = new Date(booking.checkInDate);
      const end = new Date(booking.checkOutDate);
      if (end > start) {
          const diffTime = Math.abs(end.getTime() - start.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return { numberOfNights: diffDays, totalForStay: diffDays * room.price };
      }
      return { numberOfNights: 1, totalForStay: room.price };
  }, [booking, room, isMultiDayBooking]);

  const [finalSalePrice, setFinalSalePrice] = useState(totalForStay.toFixed(2));
  useEffect(() => { setFinalSalePrice(totalForStay.toFixed(2)); }, [totalForStay]);

  // State for pending logic
  const [pendingType, setPendingType] = useState<'full' | 'partial'>('full');
  const [partialAmount, setPartialAmount] = useState('');
  const [partialMethod, setPartialMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);


  const amountDueForStay = useMemo(() => Math.max(0, parseFloat(finalSalePrice || '0')), [finalSalePrice]);

  const handleSubmit = () => {
    setError('');

    const price = parseFloat(finalSalePrice);
    if (isNaN(price) || price < 0) {
        setError("Please enter a valid price for the stay.");
        return;
    }

    const confirmDetails: Parameters<SellRoomModalProps['onConfirm']>[0] = {
        room, paymentMethod, customerName, booking, finalPrice: price
    };
    
    // Name is only required if a mobile payment is involved.
    const requiresName =
      paymentMethod === PaymentMethod.Mobile ||
      (paymentMethod === PaymentMethod.Pending &&
        pendingType === 'partial' &&
        partialMethod === PaymentMethod.Mobile);

    if (requiresName && !customerName.trim()) {
      setError("Please enter the customer's name for this payment type.");
      return;
    }

    if (paymentMethod === PaymentMethod.Pending) {
      if (pendingType === 'partial') {
        const amount = parseFloat(partialAmount);
        if (isNaN(amount) || amount <= 0) {
          setError('Please enter a valid partial payment amount.');
          return;
        }
        if (amount >= amountDueForStay) {
          setError(`Partial amount must be less than the amount due of $${amountDueForStay.toFixed(2)}.`);
          return;
        }
        confirmDetails.partialDetails = { amount, method: partialMethod };
      }
    }

    onConfirm(confirmDetails);
  };

  const paymentOptions = [
    { id: PaymentMethod.Cash, label: 'Cash' },
    { id: PaymentMethod.Mobile, label: 'Mobile' },
    { id: PaymentMethod.Pending, label: 'Pending' }
  ];

  const subOptionButtonClass = (isActive: boolean) =>
    `py-2 px-4 text-sm font-bold rounded-md border-2 transition-all duration-200 ${
      isActive
        ? 'bg-amber-400 text-brand-dark border-amber-400'
        : 'bg-brand-gray/50 text-gray-300 border-brand-cyan/30 hover:bg-brand-light-gray'
    }`;

  const showCustomerNameInput =
    paymentMethod === PaymentMethod.Mobile ||
    (paymentMethod === PaymentMethod.Pending &&
        pendingType === 'partial' &&
        partialMethod === PaymentMethod.Mobile);


  return (
    <div className="fixed inset-0 bg-brand-dark/50 flex items-center justify-center z-50">
      <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop sparkle-effect">
        <h2 className="text-3xl font-bold text-brand-gold font-serif mb-2 text-glow-gold">Sell Room: {room.name}</h2>
        
        <div className="p-4 rounded-lg panel-inset-glass mb-6 space-y-2 text-sm">
          <div className="flex justify-between"><span>Price per Night:</span> <span>${room.price.toFixed(2)}</span></div>
          {isMultiDayBooking && <div className="flex justify-between"><span>Number of Nights:</span> <span>{numberOfNights}</span></div>}
          <div className="flex justify-between font-semibold items-center">
            <label htmlFor="total-stay-price" className="cursor-pointer">Total for Stay:</label>
            <input 
              id="total-stay-price"
              type="number"
              value={finalSalePrice}
              onChange={(e) => setFinalSalePrice(e.target.value)}
              className="w-32 text-right font-semibold bg-transparent border-b-2 border-brand-cyan/20 focus:border-brand-cyan focus:outline-none transition-colors duration-300"
            />
          </div>
          
          <div className="flex justify-between font-bold text-lg text-white pt-2 border-t border-white/10"><span>Amount Due Now:</span> <span className="text-brand-cyan text-glow-cyan">${amountDueForStay.toFixed(2)}</span></div>
        </div>
        
        <div className="space-y-4">
          {showCustomerNameInput && (
             <div>
                <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Customer Name</label>
                <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full input-glow"
                placeholder="Required for this payment type"
                />
            </div>
          )}

          <div className="space-y-4">
              <div>
                <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Select Payment Method</label>
                <div className="grid grid-cols-3 gap-3">
                  {paymentOptions.map(option => (
                    <button 
                      key={option.id}
                      onClick={() => {
                        setPaymentMethod(option.id);
                        setError('');
                      }}
                      className={`py-3 px-4 text-sm font-bold rounded-md liquid-crystal-button ${paymentMethod === option.id ? 'active' : ''}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === PaymentMethod.Pending && (
                <div className="p-4 bg-brand-light-gray/30 rounded-lg border border-white/10 mt-4 space-y-4">
                  <label className="text-sm font-bold text-gray-400 block tracking-wider">Pending Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => setPendingType('full')} className={subOptionButtonClass(pendingType === 'full')}>Full</button>
                    <button onClick={() => setPendingType('partial')} className={subOptionButtonClass(pendingType === 'partial')}>Partial</button>
                  </div>

                  {pendingType === 'partial' && (
                    <div className="space-y-4 pt-4 border-t border-white/10">
                      <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Partial Amount Paid</label>
                        <input type="number" value={partialAmount} onChange={e => setPartialAmount(e.target.value)} className="w-full input-glow" placeholder="0.00" />
                      </div>
                      <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Partial Payment Method</label>
                        <div className="grid grid-cols-2 gap-3">
                          <button onClick={() => setPartialMethod(PaymentMethod.Cash)} className={subOptionButtonClass(partialMethod === PaymentMethod.Cash)}>Cash</button>
                          <button onClick={() => setPartialMethod(PaymentMethod.Mobile)} className={subOptionButtonClass(partialMethod === PaymentMethod.Mobile)}>Mobile</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
        </div>
        
        {error && <p className="text-sm text-red-400 mt-4">{error}</p>}

        <div className="mt-8 flex justify-end space-x-4">
          <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            Cancel
          </button>
          <button onClick={handleSubmit} className="py-2 px-6 font-bold rounded-full holographic-button">
            Confirm Sale
          </button>
        </div>
      </div>
    </div>
  );
};

export default SellRoomModal;