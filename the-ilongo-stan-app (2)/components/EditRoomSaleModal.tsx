import React, { useState } from 'react';
import { Sale, PaymentMethod, Room, SaleStatus } from '../types';

interface EditRoomSaleModalProps {
  sale: Sale;
  rooms: Room[];
  onClose: () => void;
  onConfirm: (updatedSale: Sale) => void;
}

const EditRoomSaleModal: React.FC<EditRoomSaleModalProps> = ({ sale, rooms, onClose, onConfirm }) => {
  const [selectedRoomId, setSelectedRoomId] = useState(sale.itemId);
  const [customerName, setCustomerName] = useState(sale.customerName || '');
  const [price, setPrice] = useState(sale.price.toString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(sale.paymentMethod);
  const [status, setStatus] = useState<SaleStatus>(sale.status);
  const [error, setError] = useState('');

  const handleSubmit = () => {
    setError('');
    const parsedPrice = parseFloat(price);

    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setError('VALIDATION_ERROR: Invalid price format.');
      return;
    }

    const selectedRoom = rooms.find(r => r.id === selectedRoomId);
    if (!selectedRoom) {
      setError('VALIDATION_ERROR: Room asset not found.');
      return;
    }

    const updatedSale: Sale = {
      ...sale,
      itemId: selectedRoomId,
      itemName: selectedRoom.name,
      price: parsedPrice,
      paymentMethod,
      customerName: customerName.trim(),
      status,
    };

    onConfirm(updatedSale);
  };

  const toggleClass = (isActive: boolean) =>
    `py-3 px-4 text-[10px] font-black uppercase tracking-widest rounded-lg w-full transition-all border ${
      isActive 
        ? 'bg-brand-cyan text-brand-dark border-brand-cyan shadow-[0_0_15px_rgba(0,246,255,0.4)]' 
        : 'bg-brand-dark/50 text-gray-500 border-white/10 hover:border-brand-cyan/40'
    }`;

  return (
    <div className="fixed inset-0 bg-brand-dark/95 backdrop-blur-xl flex items-center justify-center z-[100] p-4">
      <div className="w-full max-w-lg p-10 rounded-3xl panel-glass border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.9)] animate-fade-in-scale relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent animate-scan-light opacity-50"></div>

        <h2 className="text-3xl font-black text-brand-gold font-serif mb-1 text-glow-gold uppercase tracking-tighter">Modify Transaction</h2>
        <p className="text-[10px] font-black text-gray-500 mb-8 uppercase tracking-[0.4em] border-b border-white/5 pb-4">
            Security Override // ID: {sale.id.slice(-8)}
        </p>
        
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block mb-2">Asset Link</label>
                    <select 
                        value={selectedRoomId} 
                        onChange={e => setSelectedRoomId(e.target.value)}
                        className="w-full px-4 py-3 bg-brand-dark/50 border border-white/10 rounded-lg text-sm font-bold text-white input-glow appearance-none"
                    >
                        {rooms.map(room => (
                            <option key={room.id} value={room.id} className="bg-brand-dark">{room.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block mb-2">Settlement Value</label>
                    <input
                        type="number"
                        value={price}
                        onChange={e => setPrice(e.target.value)}
                        className="w-full px-4 py-3 bg-brand-dark/50 border border-white/10 rounded-lg text-sm font-bold text-white input-glow"
                    />
                </div>
            </div>

            <div>
                <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block mb-2">Client Identification</label>
                <input
                    type="text"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-dark/50 border border-white/10 rounded-lg text-sm font-bold text-white input-glow uppercase tracking-wider"
                    placeholder="Guest Name"
                />
            </div>

            <div className="space-y-3">
                <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block text-center">Settlement Strategy</label>
                <div className="grid grid-cols-3 gap-2">
                   <button onClick={() => setPaymentMethod(PaymentMethod.Cash)} className={toggleClass(paymentMethod === PaymentMethod.Cash)}>Cash</button>
                   <button onClick={() => setPaymentMethod(PaymentMethod.Mobile)} className={toggleClass(paymentMethod === PaymentMethod.Mobile)}>Mobile</button>
                   <button onClick={() => setPaymentMethod(PaymentMethod.Pending)} className={toggleClass(paymentMethod === PaymentMethod.Pending)}>Pending</button>
                </div>
            </div>

            <div className="space-y-3">
                <label className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em] block text-center">Process Status</label>
                <div className="grid grid-cols-2 gap-4">
                   <button onClick={() => setStatus(SaleStatus.Active)} className={toggleClass(status === SaleStatus.Active)}>Occupied</button>
                   <button onClick={() => setStatus(SaleStatus.CheckedOut)} className={toggleClass(status === SaleStatus.CheckedOut)}>Archived</button>
                </div>
            </div>
        </div>
        
        {error && <p className="text-[10px] text-red-500 font-black mt-8 text-center animate-pulse uppercase tracking-wider">{error}</p>}

        <div className="mt-10 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 border border-white/10 text-gray-500 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-white/5 transition-all">
            Discard
          </button>
          <button onClick={handleSubmit} className="flex-[2] py-4 font-black text-[10px] uppercase tracking-[0.2em] rounded-xl holographic-button text-brand-dark shadow-2xl">
            Update Core Record
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditRoomSaleModal;