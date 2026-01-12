
import React, { useState, useMemo, useEffect } from 'react';
import { LodgeData, Booking } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface BookingModalProps {
  lodgeData: LodgeData;
  onClose: () => void;
  onConfirm: (booking: Omit<Booking, 'id' | 'recordedById' | 'recordedByName'>) => void;
}

const BookingModal: React.FC<BookingModalProps> = ({ lodgeData, onClose, onConfirm }) => {
  const { t } = useLanguage();
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [error, setError] = useState('');

  // States for multi-day calculation
  const [numberOfNights, setNumberOfNights] = useState(0);
  const [totalCost, setTotalCost] = useState(0);

  const availableRooms = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const bookedRoomIds = new Set(lodgeData.bookings.map(b => b.roomId));
    const activeSoldRoomIds = new Set(lodgeData.roomSales.filter(s => s.status === 'active' && s.saleTimestamp.startsWith(today)).map(s => s.itemId));
    return lodgeData.rooms.filter(r => !bookedRoomIds.has(r.id) && !activeSoldRoomIds.has(r.id));
  }, [lodgeData]);

  const selectedRoom = useMemo(() => {
    return lodgeData.rooms.find(r => r.id === selectedRoomId);
  }, [selectedRoomId, lodgeData.rooms]);

  useEffect(() => {
    if (checkInDate && checkOutDate && selectedRoom) {
      const start = new Date(checkInDate);
      const end = new Date(checkOutDate);
      if (end > start) {
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        setNumberOfNights(diffDays);
        setTotalCost(diffDays * selectedRoom.price);
      } else {
        setNumberOfNights(0);
        setTotalCost(0);
      }
    }
  }, [checkInDate, checkOutDate, selectedRoom]);

  const handleSubmit = () => {
    setError('');
    if (!selectedRoomId || !customerName.trim() || !checkInDate || !checkOutDate) {
      setError('Please fill in all booking details.');
      return;
    }
    if (numberOfNights <= 0) {
      setError('Check-out date must be after the check-in date.');
      return;
    }

    const newBooking: Omit<Booking, 'id' | 'recordedById' | 'recordedByName'> = {
      roomId: selectedRoomId,
      roomName: selectedRoom!.name,
      customerName,
      checkInDate,
      checkOutDate,
      bookingTimestamp: new Date().toISOString(),
    };

    onConfirm(newBooking);
  };
  
  const getMinCheckoutDate = () => {
    if (!checkInDate) return new Date().toISOString().split("T")[0];
    const nextDay = new Date(checkInDate);
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay.toISOString().split("T")[0];
  };


  return (
    <div className="fixed inset-0 bg-brand-dark/50 flex items-center justify-center z-50">
      <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop sparkle-effect">
        <h2 className="text-3xl font-bold text-brand-gold font-serif mb-6 text-glow-gold">{t('create_booking')}</h2>

        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('room_name')}</label>
                    <select value={selectedRoomId} onChange={e => setSelectedRoomId(e.target.value)} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow appearance-none">
                        <option value="" disabled>Select a room</option>
                        {availableRooms.map(room => (
                            <option key={room.id} value={room.id}>{room.name} - ${room.price}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('enter_customer_name')}</label>
                    <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"/>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('check_in_date')}</label>
                    <input type="date" value={checkInDate} onChange={e => setCheckInDate(e.target.value)} min={new Date().toISOString().split("T")[0]} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"/>
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('check_out_date')}</label>
                    <input type="date" value={checkOutDate} onChange={e => setCheckOutDate(e.target.value)} min={getMinCheckoutDate()} disabled={!checkInDate} className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow disabled:opacity-50"/>
                </div>
            </div>
            {totalCost > 0 && (
              <div className="text-center p-2 bg-brand-dark/40 rounded-md">
                <p className="text-gray-300 font-semibold">
                  {t('duration')}: <span className="text-white">{numberOfNights} {t('nights')}</span> | {t('total_cost')}: <span className="text-brand-gold text-glow-gold">${totalCost.toFixed(2)}</span>
                </p>
              </div>
            )}
        </div>

        {error && <p className="text-sm text-red-400 mt-4 text-center">{error}</p>}

        <div className="mt-8 flex justify-end space-x-4">
          <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            {t('cancel')}
          </button>
          <button onClick={handleSubmit} className="py-2 px-6 font-bold rounded-full holographic-button">
            {t('confirm_booking')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
