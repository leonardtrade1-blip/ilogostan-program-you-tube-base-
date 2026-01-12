import React, { useState, useMemo } from 'react';
import { LodgeData, Sale, Booking } from '../types';
import AnimatedListItem from './shared/AnimatedListItem';

interface BookingAndAdvancedSaleSummaryModalProps {
  lodgeData: LodgeData;
  onClose: () => void;
}

const BookingAndAdvancedSaleSummaryModal: React.FC<BookingAndAdvancedSaleSummaryModalProps> = ({ lodgeData, onClose }) => {
    const [activeTab, setActiveTab] = useState<'bookings' | 'advancedSales'>('bookings');

    const advancedSales = useMemo(() => 
        lodgeData.roomSales.filter(s => s.isAdvancedSale)
            .sort((a,b) => new Date(b.saleTimestamp).getTime() - new Date(a.saleTimestamp).getTime()),
        [lodgeData.roomSales]
    );

    const bookings = useMemo(() =>
        [...lodgeData.bookings].sort((a,b) => new Date(a.checkInDate).getTime() - new Date(b.checkInDate).getTime()),
        [lodgeData.bookings]
    );
    
    const getTabClass = (tabName: 'bookings' | 'advancedSales') => {
        return `w-1/2 py-3 text-center font-bold tracking-wider text-lg transition-all duration-300 outline-none transform hover:-translate-y-1 ${
        activeTab === tabName 
            ? 'text-brand-cyan border-b-2 border-brand-cyan' 
            : 'text-gray-500 hover:text-gray-200 border-b-2 border-transparent'
        }`;
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in-scale">
            <div className="w-full max-w-3xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[80vh]">
                <div className="flex-shrink-0">
                    <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold mb-4">
                        Booking & Advanced Sale Details
                    </h2>
                     <div className="flex border-b border-white/10">
                        <button onClick={() => setActiveTab('bookings')} className={getTabClass('bookings')}>Bookings ({bookings.length})</button>
                        <button onClick={() => setActiveTab('advancedSales')} className={getTabClass('advancedSales')}>Advanced Sales ({advancedSales.length})</button>
                     </div>
                </div>

                <div className="flex-grow overflow-y-auto mt-4 pr-4">
                    {activeTab === 'bookings' && (
                        <div className="space-y-3">
                            {bookings.length > 0 ? bookings.map((booking, index) => (
                                <AnimatedListItem key={booking.id} index={index}>
                                    <div className="p-4 bg-brand-dark/40 rounded-lg">
                                        <div className="flex justify-between items-center">
                                            <p className="font-bold text-lg">{booking.roomName}</p>
                                            <p className="font-mono text-sm text-gray-400">
                                                {new Date(booking.checkInDate).toLocaleDateString()} - {new Date(booking.checkOutDate).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <p className="text-sm text-gray-300">Guest: {booking.customerName}</p>
                                    </div>
                                </AnimatedListItem>
                            )) : <p className="text-center text-gray-500 pt-10">No active bookings.</p>}
                        </div>
                    )}
                    {activeTab === 'advancedSales' && (
                         <div className="space-y-3">
                            {advancedSales.length > 0 ? advancedSales.map((sale, index) => (
                                <AnimatedListItem key={sale.id} index={index}>
                                    <div className="p-4 bg-brand-dark/40 rounded-lg">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-bold text-lg">{sale.itemName}</p>
                                                <p className="text-sm text-gray-300">Guest: {sale.customerName}</p>
                                            </div>
                                            <p className="font-bold font-mono text-xl text-brand-gold text-glow-gold">${sale.price.toFixed(2)}</p>
                                        </div>
                                        <p className="text-sm mt-2 pt-2 border-t border-white/10 text-gray-400">
                                            <span className="font-semibold text-gray-300">Reason:</span> {sale.description}
                                        </p>
                                    </div>
                                </AnimatedListItem>
                            )) : <p className="text-center text-gray-500 pt-10">No advanced sales recorded today.</p>}
                        </div>
                    )}
                </div>

                <div className="mt-8 flex justify-end flex-shrink-0">
                    <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BookingAndAdvancedSaleSummaryModal;