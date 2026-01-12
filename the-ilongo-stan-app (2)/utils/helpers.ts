

import { Room, LodgeData, PaymentMethod, Sale, Booking, SaleStatus } from '../types';

export type RoomStatusInfo = {
  status: 'Sold' | 'Booked' | 'Available';
  isPending: boolean;
  sale?: Sale;
  booking?: Booking;
};

export const getRoomStatus = (room: Room, lodgeData: LodgeData, currentBusinessDay: string): RoomStatusInfo => {
    // 1. Check for an active, occupied sale
    const activeSale = lodgeData.roomSales.find(s => s.itemId === room.id && s.status === SaleStatus.Active);
    if (activeSale) {
      return { 
          status: 'Sold', 
          sale: activeSale, 
          isPending: activeSale.paymentMethod === PaymentMethod.Pending, 
        };
    }

    // 2. Check for a current booking
    const booking = lodgeData.bookings.find(b => b.roomId === room.id && new Date(b.checkInDate).toISOString().split('T')[0] <= currentBusinessDay);
    if (booking) {
      return { status: 'Booked', booking: booking, isPending: false };
    }

    // 3. Otherwise, it's available
    return { status: 'Available', isPending: false };
  };