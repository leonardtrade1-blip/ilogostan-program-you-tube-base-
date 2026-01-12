
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { LodgeData, Room, Sale, PaymentMethod, Booking, SaleStatus, User } from '../types';
import { getRoomStatus } from '../utils/helpers';
import ExpenseSection from './ExpenseSection';
import AllRoomSalesModal from './AllRoomSalesModal';
import AnimatedListItem from './shared/AnimatedListItem';
import EmptyState from './shared/EmptyState';
import CustomSaleModal from './CustomSaleModal';
import BookingAndAdvancedSaleSummaryModal from './BookingAndCustomSaleSummaryModal';
import BookingModal from './BookingModal';
import ClearPendingModal from './ClearPendingModal';
import EditRoomSaleModal from './EditRoomSaleModal';
import ConfirmationModal from './ConfirmationModal';
import { DeleteIcon, AlertTriangleIcon } from './Icons';
import { useLanguage } from '../contexts/LanguageContext';

interface RoomManagementProps {
  lodgeData: LodgeData;
  setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
  currentUser: User;
}

const QuickMobileModal: React.FC<{ roomName: string; onClose: () => void; onConfirm: (name: string) => void }> = ({ roomName, onClose, onConfirm }) => {
    const { t } = useLanguage();
    const [name, setName] = useState('');
    return (
        <div className="fixed inset-0 bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-scale">
            <div className="bg-brand-gray border border-white/10 p-6 rounded-xl shadow-2xl w-full max-w-md">
                <h3 className="text-xl font-bold text-brand-cyan mb-4">{t('mobile_sale_title')}: <span className="text-white">{roomName}</span></h3>
                <input 
                    autoFocus
                    type="text" 
                    placeholder={t('enter_customer_name')}
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    onKeyDown={e => e.key === 'Enter' && name.trim() && onConfirm(name)}
                    className="w-full px-4 py-3 bg-brand-dark border border-white/20 rounded-lg text-lg mb-4 focus:outline-none focus:border-brand-cyan transition-colors input-glow"
                />
                <div className="flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 rounded-md text-gray-400 hover:text-white">{t('cancel')}</button>
                    <button onClick={() => name.trim() && onConfirm(name)} className="px-6 py-2 bg-brand-cyan text-brand-dark font-bold rounded-md hover:bg-cyan-400">{t('confirm_mobile_sale')}</button>
                </div>
            </div>
        </div>
    );
};

const QuickPendingModal: React.FC<{ roomName: string; price: number; onClose: () => void; onConfirm: (details: { type: 'full' | 'partial', partialAmount?: number, partialMethod?: PaymentMethod.Cash | PaymentMethod.Mobile }) => void }> = ({ roomName, price, onClose, onConfirm }) => {
    const { t } = useLanguage();
    const [type, setType] = useState<'full' | 'partial'>('full');
    const [partialAmount, setPartialAmount] = useState('');
    const [partialMethod, setPartialMethod] = useState<PaymentMethod.Cash | PaymentMethod.Mobile>(PaymentMethod.Cash);
    
    const handleSubmit = () => {
        if (type === 'full') {
            onConfirm({ type: 'full' });
        } else {
            const amount = parseFloat(partialAmount);
            if (amount > 0 && amount < price) {
                onConfirm({ type: 'partial', partialAmount: amount, partialMethod });
            }
        }
    };

    return (
        <div className="fixed inset-0 bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-scale">
            <div className="bg-brand-gray border border-white/10 p-6 rounded-xl shadow-2xl w-full max-w-md">
                <h3 className="text-xl font-bold text-amber-400 mb-2">{t('pending_sale_title')}: <span className="text-white">{roomName}</span></h3>
                <p className="text-gray-400 mb-6">{t('total_amount')}: <span className="text-white font-mono">${price.toFixed(2)}</span></p>
                
                <div className="flex gap-4 mb-4">
                    <button onClick={() => setType('full')} className={`flex-1 py-2 rounded-md border ${type === 'full' ? 'bg-amber-400 text-brand-dark border-amber-400' : 'border-white/20 text-gray-400'}`}>{t('full_pending')}</button>
                    <button onClick={() => setType('partial')} className={`flex-1 py-2 rounded-md border ${type === 'partial' ? 'bg-amber-400 text-brand-dark border-amber-400' : 'border-white/20 text-gray-400'}`}>{t('partial_payment')}</button>
                </div>

                {type === 'partial' && (
                    <div className="space-y-3 mb-4 p-4 bg-brand-dark/30 rounded-lg">
                        <input 
                            autoFocus
                            type="number" 
                            placeholder={t('amount_paid_now')}
                            value={partialAmount} 
                            onChange={e => setPartialAmount(e.target.value)} 
                            className="w-full px-4 py-2 bg-brand-dark border border-white/20 rounded-md focus:outline-none focus:border-amber-400 input-glow"
                        />
                        <div className="flex gap-2">
                            <button onClick={() => setPartialMethod(PaymentMethod.Cash)} className={`flex-1 text-xs py-1 rounded ${partialMethod === PaymentMethod.Cash ? 'bg-white text-black' : 'bg-brand-dark text-gray-400'}`}>Cash</button>
                            <button onClick={() => setPartialMethod(PaymentMethod.Mobile)} className={`flex-1 text-xs py-1 rounded ${partialMethod === PaymentMethod.Mobile ? 'bg-white text-black' : 'bg-brand-dark text-gray-400'}`}>Mobile</button>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-3 mt-6">
                    <button onClick={onClose} className="px-4 py-2 rounded-md text-gray-400 hover:text-white">{t('cancel')}</button>
                    <button onClick={handleSubmit} className="px-6 py-2 bg-amber-400 text-brand-dark font-bold rounded-md hover:bg-amber-300">{t('confirm_pending')}</button>
                </div>
            </div>
        </div>
    );
};

const RoomManagement: React.FC<RoomManagementProps> = ({ lodgeData, setLodgeData, currentUser }) => {
  const { t } = useLanguage();
  const [roomInput, setRoomInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info', message: string } | null>(null);
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [suggestions, setSuggestions] = useState<Room[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isCustomSaleModalOpen, setIsCustomSaleModalOpen] = useState(false);
  const [isAllSalesModalOpen, setIsAllSalesModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [clearingPendingSale, setClearingPendingSale] = useState<Sale | null>(null);
  const [editingRoomSale, setEditingRoomSale] = useState<Sale | null>(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const inputRef = useRef<HTMLInputElement>(null);

  const findRoom = (name: string) => lodgeData.rooms.find(r => r.name.toLowerCase() === name.trim().toLowerCase());

  useEffect(() => {
    if (feedback) {
        const timer = setTimeout(() => setFeedback(null), 3000);
        return () => clearTimeout(timer);
    }
  }, [feedback]);

  const processSale = (
      room: Room, 
      paymentMethod: PaymentMethod, 
      customerName?: string, 
      partialDetails?: { amount: number, method: PaymentMethod.Cash | PaymentMethod.Mobile }
  ) => {
      const today = new Date().toISOString().split('T')[0];
      const { status, sale: activeSale, booking } = getRoomStatus(room, lodgeData, lodgeData.currentBusinessDay);
      
      let updatedRoomSales = [...lodgeData.roomSales];

      if (status === 'Sold' && activeSale) {
          updatedRoomSales = updatedRoomSales.map(s => 
              s.id === activeSale.id 
              ? { ...s, status: SaleStatus.CheckedOut, checkoutTimestamp: new Date().toISOString() } 
              : s
          );
      }

      let linkedBookingId = undefined;
      let finalCustomerName = customerName;

      if (status === 'Booked' && booking) {
          const isCheckinToday = new Date(booking.checkInDate).toISOString().split('T')[0] === today;
          if (isCheckinToday) {
             linkedBookingId = booking.id;
             if (!finalCustomerName) finalCustomerName = booking.customerName;
          }
      }

      const newSale: Sale = {
          id: `sale-${Date.now()}`,
          itemId: room.id,
          itemName: room.name,
          price: room.price,
          paymentMethod: paymentMethod,
          customerName: finalCustomerName,
          saleTimestamp: new Date().toISOString(),
          isResale: status === 'Sold',
          partialAmountPaid: partialDetails?.amount,
          partialPaymentMethod: partialDetails?.method,
          status: SaleStatus.Active,
          bookingId: linkedBookingId,
          recordedById: currentUser.id,
          recordedByName: currentUser.displayName || currentUser.name,
      };

      updatedRoomSales.push(newSale);

      setLodgeData(prev => ({
          ...prev,
          roomSales: updatedRoomSales,
      }));

      let actionText = status === 'Sold' ? t('room_resold') : t('room_sold');
      setFeedback({ type: 'success', message: `${room.name} ${actionText} via ${paymentMethod}` });
      clearInput();
  };

  const handleCashClick = () => {
    const r = findRoom(roomInput);
    if (r) {
      processSale(r, PaymentMethod.Cash);
    } else {
      setFeedback({ type: 'error', message: t('room_not_found') });
    }
  };
  
  const handleSimpleCheckout = (room: Room) => {
      const { sale: activeSale } = getRoomStatus(room, lodgeData, lodgeData.currentBusinessDay);
      if (!activeSale) return;
      
      setLodgeData(prev => ({
          ...prev,
          roomSales: prev.roomSales.map(s => 
              s.id === activeSale.id 
              ? { ...s, status: SaleStatus.CheckedOut, checkoutTimestamp: new Date().toISOString() } 
              : s
          )
      }));
      setFeedback({ type: 'info', message: `${room.name} ${t('room_checkout_cleaned')}` });
  };

  const clearInput = () => {
      setRoomInput('');
      setSuggestions([]);
      setShowSuggestions(false);
      inputRef.current?.focus();
  };

  const handleConfirmBooking = (newBookingData: Omit<Booking, 'id' | 'recordedById' | 'recordedByName'>) => {
    const newBooking: Booking = {
      ...newBookingData,
      id: `booking-${Date.now()}`,
      recordedById: currentUser.id,
      recordedByName: currentUser.displayName || currentUser.name,
    };

    setLodgeData(prev => ({
      ...prev,
      bookings: [...prev.bookings, newBooking],
    }));
    setIsBookingModalOpen(false);
    setFeedback({ type: 'success', message: `Booking for ${newBooking.customerName} confirmed.` });
  };

  const handleConfirmCustomSale = (details: {
    room: Room;
    price: number;
    paymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile;
    customerName: string;
    description: string;
  }) => {
    const newSale: Sale = {
      id: `adv-sale-${Date.now()}`,
      itemId: details.room.id,
      itemName: details.room.name,
      price: details.price,
      paymentMethod: details.paymentMethod,
      customerName: details.customerName,
      description: details.description,
      saleTimestamp: new Date().toISOString(),
      status: SaleStatus.Active,
      recordedById: currentUser.id,
      recordedByName: currentUser.displayName || currentUser.name,
      isAdvancedSale: true,
    };

    setLodgeData(prev => ({
      ...prev,
      roomSales: [...prev.roomSales, newSale],
    }));
    setIsCustomSaleModalOpen(false);
    setFeedback({ type: 'success', message: `Custom sale for ${details.room.name} recorded.` });
  };

  const handleCancelBooking = (bookingId: string) => {
    setConfirmModal({
        isOpen: true,
        title: t('delete'),
        message: "Are you sure you want to cancel this booking?",
        onConfirm: () => {
            setLodgeData(prev => ({
                ...prev,
                bookings: prev.bookings.filter(b => b.id !== bookingId)
            }));
        }
    });
  };

   const handleConfirmPendingPayment = (
     saleId: string, 
     finalPaymentMethod: PaymentMethod.Cash | PaymentMethod.Mobile, 
     isFullSettlement: boolean,
     amountPaidNow: number,
     customerName?: string
    ) => {
      setLodgeData(prev => ({
        ...prev,
        roomSales: prev.roomSales.map(sale => {
          if (sale.id !== saleId) return sale;

          const currentPrice = sale.price;
          const prevPaid = sale.partialAmountPaid || 0;
          const newTotalPaid = prevPaid + amountPaidNow;
          const effectivelyFull = isFullSettlement || newTotalPaid >= currentPrice;

          return { 
            ...sale, 
            status: effectivelyFull ? SaleStatus.CheckedOut : SaleStatus.Active, 
            checkoutTimestamp: effectivelyFull ? new Date().toISOString() : undefined,
            paymentMethod: effectivelyFull ? finalPaymentMethod : PaymentMethod.Pending, 
            partialAmountPaid: effectivelyFull ? undefined : newTotalPaid,
            partialPaymentMethod: effectivelyFull ? undefined : finalPaymentMethod,
            customerName: customerName || sale.customerName
          };
        })
      }));
      setClearingPendingSale(null);
    };

    const handleUpdateRoomSale = (updatedSale: Sale) => {
        setLodgeData(prev => ({
            ...prev,
            roomSales: prev.roomSales.map(s => s.id === updatedSale.id ? updatedSale : s)
        }));
        setEditingRoomSale(null);
    };

    const handleDeleteRoomSale = (saleId: string) => {
        setConfirmModal({
            isOpen: true, title: t('delete'), message: "Are you sure you want to permanently delete this sale record?",
            onConfirm: () => {
                setLodgeData(prev => ({ ...prev, roomSales: prev.roomSales.filter(s => s.id !== saleId) }));
            }
        });
    };

  const bookings = useMemo(() => [...lodgeData.bookings].sort((a,b) => new Date(b.bookingTimestamp).getTime() - new Date(a.bookingTimestamp).getTime()), [lodgeData.bookings]);
  const advancedSales = useMemo(() => lodgeData.roomSales.filter(s => s.isAdvancedSale), [lodgeData.roomSales]);
  const currentRoomSales = lodgeData.roomSales;
  const modalRoom = useMemo(() => findRoom(roomInput), [roomInput, lodgeData.rooms]);

  return (
    <div className="space-y-8">
      <ConfirmationModal isOpen={confirmModal.isOpen} onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })} onConfirm={confirmModal.onConfirm} title={confirmModal.title}><p>{confirmModal.message}</p></ConfirmationModal>
      {isBookingModalOpen && <BookingModal lodgeData={lodgeData} onClose={() => setIsBookingModalOpen(false)} onConfirm={handleConfirmBooking} />}
      {isCustomSaleModalOpen && <CustomSaleModal lodgeData={lodgeData} onClose={() => setIsCustomSaleModalOpen(false)} onConfirm={handleConfirmCustomSale} currentUser={currentUser} />}
      {isDetailsModalOpen && <BookingAndAdvancedSaleSummaryModal lodgeData={lodgeData} onClose={() => setIsDetailsModalOpen(false)} />}
      {clearingPendingSale && <ClearPendingModal sale={clearingPendingSale} onClose={() => setClearingPendingSale(null)} onConfirm={handleConfirmPendingPayment} />}
      {editingRoomSale && <EditRoomSaleModal sale={editingRoomSale} rooms={lodgeData.rooms} onClose={() => setEditingRoomSale(null)} onConfirm={handleUpdateRoomSale} />}
      {isAllSalesModalOpen && <AllRoomSalesModal sales={lodgeData.roomSales} onClose={() => setIsAllSalesModalOpen(false)} onDelete={handleDeleteRoomSale} onClearPending={(s) => { setClearingPendingSale(s); }} onEdit={(s) => setEditingRoomSale(s)} />}
      
      {showMobileModal && modalRoom && (
          <QuickMobileModal 
            roomName={modalRoom.name} 
            onClose={() => setShowMobileModal(false)} 
            onConfirm={(name) => { setShowMobileModal(false); processSale(modalRoom, PaymentMethod.Mobile, name); }} 
          />
      )}
      {showPendingModal && modalRoom && (
          <QuickPendingModal 
            roomName={modalRoom.name} 
            price={modalRoom.price}
            onClose={() => setShowPendingModal(false)} 
            onConfirm={(details) => { 
                setShowPendingModal(false); 
                processSale(modalRoom, PaymentMethod.Pending, undefined, details.type === 'partial' ? { amount: details.partialAmount!, method: details.partialMethod! } : undefined); 
            }} 
          />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
            <div className="panel-glass p-5 rounded-xl border border-brand-cyan/20 shadow-lg shadow-brand-cyan/10 relative overflow-visible z-20">
                 <div className="flex justify-between items-center mb-3">
                    <h3 className="text-xl font-bold text-brand-gold font-serif text-glow-gold uppercase tracking-widest">{t('room_entry')}</h3>
                    {feedback && (
                        <div className={`text-xs font-bold animate-fade-in-scale px-2 py-1 rounded ${feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : feedback.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-300'}`}>
                            {feedback.message}
                        </div>
                    )}
                 </div>
                 
                 <div className="space-y-4">
                     <div className="relative group">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">{t('enter_room_name')}</label>
                        <input 
                            ref={inputRef}
                            type="text" 
                            autoComplete="off"
                            value={roomInput}
                            onChange={(e) => {
                                const val = e.target.value;
                                setRoomInput(val);
                                if (val.trim()) {
                                    const lowerVal = val.toLowerCase();
                                    const filtered = lodgeData.rooms.filter(r => r.name.toLowerCase().includes(lowerVal));
                                    setSuggestions(filtered);
                                    setShowSuggestions(true);
                                    setSelectedSuggestionIndex(0);
                                } else {
                                    setSuggestions([]);
                                    setShowSuggestions(false);
                                }
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'ArrowDown') { e.preventDefault(); if (suggestions.length > 0) setSelectedSuggestionIndex(prev => (prev + 1) % suggestions.length); }
                                else if (e.key === 'ArrowUp') { e.preventDefault(); if (suggestions.length > 0) setSelectedSuggestionIndex(prev => (prev - 1 + suggestions.length) % suggestions.length); }
                                else if (e.key === 'Enter') { e.preventDefault(); if (showSuggestions && suggestions.length > 0) { const r = suggestions[selectedSuggestionIndex]; setRoomInput(r.name); setSuggestions([]); setShowSuggestions(false); } else { handleCashClick(); } }
                                else if (e.key === 'Escape') { setShowSuggestions(false); }
                            }}
                            placeholder={t('search')}
                            className="w-full text-lg font-bold bg-brand-dark/80 border border-brand-cyan/30 rounded-md py-3 px-4 focus:outline-none focus:border-brand-cyan transition-all text-white placeholder-gray-600 font-sans shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)] input-glow"
                        />
                        {roomInput && (
                            <button onClick={clearInput} className="absolute right-2 top-9 text-gray-500 hover:text-white p-1">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        )}

                        {showSuggestions && suggestions.length > 0 && (
                            <ul className="absolute left-0 right-0 top-full mt-1 bg-brand-dark/95 backdrop-blur-md border border-brand-cyan/30 rounded-md shadow-2xl max-h-60 overflow-y-auto z-50 divide-y divide-white/5">
                                {suggestions.map((room, index) => {
                                    const { status } = getRoomStatus(room, lodgeData, lodgeData.currentBusinessDay);
                                    const statusColor = status === 'Sold' ? 'text-red-400' : status === 'Booked' ? 'text-blue-400' : 'text-green-400';
                                    return (
                                        <li key={room.id} onClick={() => { setRoomInput(room.name); setSuggestions([]); setShowSuggestions(false); inputRef.current?.focus(); }} className={`px-4 py-3 cursor-pointer flex justify-between items-center transition-colors ${index === selectedSuggestionIndex ? 'bg-brand-cyan/20 border-l-4 border-brand-cyan' : 'hover:bg-white/5 border-l-4 border-transparent'}`}>
                                            <span className="font-bold text-sm text-white">{room.name}</span>
                                            <span className={`text-xs font-mono ${statusColor}`}>{status.toUpperCase()}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                     </div>

                     <div className="grid grid-cols-3 gap-3">
                         <button onClick={handleCashClick} className="h-12 rounded-md font-bold text-sm uppercase tracking-wider transition-all bg-green-500/20 border border-green-500/50 text-green-400 hover:bg-green-500/40 shadow-[0_0_10px_rgba(34,197,94,0.1)]">
                            {t('cash_enter')}
                         </button>
                         <button onClick={() => { if (findRoom(roomInput)) setShowMobileModal(true); else setFeedback({ type: 'error', message: t('room_not_found') }); }} className="h-12 rounded-md font-bold text-sm uppercase tracking-wider transition-all bg-brand-purple/20 border border-brand-purple/50 text-brand-purple hover:bg-brand-purple/40 shadow-[0_0_10px_rgba(147,51,234,0.1)]">
                            {t('mobile')}
                         </button>
                         <button onClick={() => { if (findRoom(roomInput)) setShowPendingModal(true); else setFeedback({ type: 'error', message: t('room_not_found') }); }} className="h-12 rounded-md font-bold text-sm uppercase tracking-wider transition-all bg-amber-500/20 border border-amber-500/50 text-amber-400 hover:bg-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.1)]">
                             {t('pending')}
                         </button>
                     </div>
                 </div>
            </div>

            <div className="p-6 rounded-lg panel-glass z-10">
                <h3 className="text-lg font-semibold mb-4 text-gray-300 font-sans">{t('room_status_overview')}</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {lodgeData.rooms.map((room) => {
                    const { status, sale } = getRoomStatus(room, lodgeData, lodgeData.currentBusinessDay);
                    let statusColor = 'bg-green-500/10 border-green-500/30 text-green-400';
                    let statusText = t('avail');
                    if (status === 'Sold') {
                        if (sale?.paymentMethod === PaymentMethod.Pending) { statusColor = 'bg-amber-500/10 border-amber-500/30 text-amber-400'; statusText = t('pend'); }
                        else { statusColor = 'bg-red-500/10 border-red-500/30 text-red-400'; statusText = t('sold'); }
                    } else if (status === 'Booked') { statusColor = 'bg-blue-500/10 border-blue-500/30 text-blue-400'; statusText = t('book'); }

                    return (
                        <div key={room.id} className="relative group">
                            <button onClick={() => { setRoomInput(room.name); inputRef.current?.focus(); }} className={`w-full p-2 rounded border ${statusColor} hover:brightness-125 transition-all flex flex-col items-center justify-center h-20 relative overflow-hidden panel-interactive`}>
                                <span className="font-bold text-sm z-10">{room.name}</span>
                                <span className="text-[10px] font-mono z-10">{statusText}</span>
                            </button>
                            {status === 'Sold' && (
                                <button onClick={(e) => { e.stopPropagation(); handleSimpleCheckout(room); }} className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-md hover:bg-red-600 transition-colors z-20" title="Checkout & Cleaned">OUT</button>
                            )}
                        </div>
                    );
                })}
                </div>
            </div>

             <div className="p-4 rounded-lg panel-glass z-10">
                <div className="flex justify-between items-center mb-3">
                    <h4 className="text-lg font-semibold text-brand-gold">{t('todays_sales')}</h4>
                    <button onClick={() => setIsAllSalesModalOpen(true)} className="text-sm font-semibold text-brand-cyan hover:text-white hover:underline transition-colors">{t('view_all_clear_pending')}</button>
                </div>
                <div className="max-h-48 overflow-y-auto pr-2">
                    {currentRoomSales.length > 0 ? (
                        currentRoomSales.slice().reverse().slice(0, 5).map((s) => (
                          <div key={s.id} className={`flex justify-between items-center bg-brand-dark/50 p-2 rounded-md mb-2 border-l-2 ${s.paymentMethod === 'PENDING' ? 'border-amber-400' : 'border-green-400'}`}>
                                <div><p className="font-semibold text-sm">{s.itemName}</p><p className="text-xs text-gray-400">{s.paymentMethod} {s.status === SaleStatus.Active ? '' : '(Archived)'}</p></div>
                                <p className="font-bold text-brand-gold text-sm">${s.price.toFixed(2)}</p>
                            </div>
                        ))
                    ) : ( <p className="text-center text-gray-500 text-sm py-4">{t('no_sales_yet')}</p> )}
                </div>
            </div>
        </div>

        <div className="space-y-6">
             <ExpenseSection category="room" expenses={lodgeData.roomExpenses} setLodgeData={setLodgeData} currentUser={currentUser} />
             <div className="p-6 rounded-lg panel-glass">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-baseline space-x-2">
                    <h3 className="text-xl font-semibold text-brand-cyan font-sans text-glow-cyan">{t('bookings_adv_sales')}</h3>
                    <button onClick={() => setIsDetailsModalOpen(true)} className="font-medium text-xs text-brand-cyan hover:underline hover:text-white transition-colors">({t('view_all')})</button>
                  </div>
                  <div className="flex space-x-2">
                    <button onClick={() => setIsBookingModalOpen(true)} className="px-3 py-1 bg-brand-dark border border-white/20 rounded text-xs hover:bg-white/10 transition-colors">{t('new_booking')}</button>
                    <button onClick={() => setIsCustomSaleModalOpen(true)} className="px-3 py-1 bg-brand-dark border border-white/20 rounded text-xs hover:bg-white/10 transition-colors">{t('adv_sale')}</button>
                  </div>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {bookings.length === 0 && advancedSales.length === 0 ? ( <EmptyState title="System Idle" message={t('no_active_bookings')} /> ) : (
                    <>
                      {bookings.map((item) => ( <div key={item.id} className="flex justify-between items-center bg-brand-dark/30 p-2 rounded border border-white/5"><div><p className="font-semibold text-sm">{item.roomName}</p><p className="text-xs text-blue-300">{item.customerName} ({new Date(item.checkInDate).toLocaleDateString()})</p></div><button onClick={() => handleCancelBooking(item.id)} className="text-gray-500 hover:text-red-400"><DeleteIcon /></button></div> ))}
                      {advancedSales.map((item) => ( <div key={item.id} className="flex justify-between items-center bg-brand-dark/30 p-2 rounded border border-white/5"><div><p className="font-semibold text-sm">{item.itemName} <span className="text-xs text-yellow-500">(Adv)</span></p><p className="text-xs text-gray-400">{item.customerName}</p></div><div className="flex items-center space-x-2"><p className="font-mono text-sm text-brand-gold">${item.price.toFixed(2)}</p><button onClick={() => handleDeleteRoomSale(item.id)} className="text-gray-500 hover:text-red-400"><DeleteIcon /></button></div></div> ))}
                    </>
                  )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default RoomManagement;
