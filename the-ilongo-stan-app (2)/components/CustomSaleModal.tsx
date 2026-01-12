
import React, { useState, useMemo } from 'react';
import { LodgeData, Room, PaymentMethod, User } from '../types';
import { getRoomStatus } from '../utils/helpers';
import { useLanguage } from '../contexts/LanguageContext';

interface CustomSaleModalProps {
  lodgeData: LodgeData;
  onClose: () => void;
  onConfirm: (details: {
    room: Room;
    price: number;
    paymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile;
    customerName: string;
    description: string;
  }) => void;
  currentUser: User;
}

const CustomSaleModal: React.FC<CustomSaleModalProps> = ({ lodgeData, onClose, onConfirm, currentUser }) => {
    const { t } = useLanguage();
    const [selectedRoomId, setSelectedRoomId] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [price, setPrice] = useState('');
    const [description, setDescription] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);
    const [error, setError] = useState('');

    const availableRooms = useMemo(() => {
        return lodgeData.rooms.filter(room => {
            const { status } = getRoomStatus(room, lodgeData, lodgeData.currentBusinessDay);
            return status === 'Available';
        });
    }, [lodgeData]);
    
    const selectedRoom = useMemo(() => lodgeData.rooms.find(r => r.id === selectedRoomId), [lodgeData.rooms, selectedRoomId]);

    const handleSubmit = () => {
        setError('');
        const parsedPrice = parseFloat(price);

        if (!selectedRoomId) {
            setError('Please select a room.'); return;
        }
        if (!customerName.trim()) {
            setError('Please enter the customer\'s name.'); return;
        }
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
            setError('Please enter a valid sale price.'); return;
        }
        if (!description.trim()) {
            setError('Please provide a description for the price change.'); return;
        }

        onConfirm({
            room: selectedRoom!,
            price: parsedPrice,
            paymentMethod,
            customerName,
            description,
        });
    };
    
    const subOptionButtonClass = (isActive: boolean) =>
    `py-2 px-4 text-sm font-bold rounded-md border-2 transition-all duration-200 w-full ${
      isActive
        ? 'bg-amber-400 text-brand-dark border-amber-400'
        : 'bg-brand-gray/50 text-gray-300 border-white/20 hover:bg-brand-light-gray'
    }`;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in-scale">
            <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop">
                <h2 className="text-3xl font-bold text-brand-gold font-serif mb-6 text-glow-gold">{t('add_advanced_sale')}</h2>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('room_name')}</label>
                            <select value={selectedRoomId} onChange={e => { setSelectedRoomId(e.target.value); setPrice(lodgeData.rooms.find(r=>r.id===e.target.value)?.price.toString() || ''); }} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow appearance-none">
                                <option value="" disabled>Select an available room</option>
                                {availableRooms.map(room => (
                                    <option key={room.id} value={room.id}>{room.name} - ${room.price}</option>
                                ))}
                            </select>
                        </div>
                         <div>
                            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('custom_price')}</label>
                            <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow" placeholder="0.00"/>
                        </div>
                    </div>
                     <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('enter_customer_name')}</label>
                        <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"/>
                    </div>
                     <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('reason_desc')}</label>
                        <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full h-20 px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow" placeholder="Reason for custom price..." />
                    </div>
                    <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('payment_details')}</label>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => setPaymentMethod(PaymentMethod.Cash)} className={subOptionButtonClass(paymentMethod === PaymentMethod.Cash)}>Cash</button>
                            <button onClick={() => setPaymentMethod(PaymentMethod.Mobile)} className={subOptionButtonClass(paymentMethod === PaymentMethod.Mobile)}>Mobile</button>
                        </div>
                    </div>
                </div>

                {error && <p className="text-sm text-red-400 mt-4 text-center">{error}</p>}

                <div className="mt-8 flex justify-end space-x-4">
                    <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
                        {t('cancel')}
                    </button>
                    <button onClick={handleSubmit} className="py-2 px-6 font-bold rounded-full holographic-button">
                        {t('confirm_check_in')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CustomSaleModal;
