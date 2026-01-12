
import React, { useState, useMemo } from 'react';
import { LodgeData, PaymentMethod, Sale, Settings, SaleStatus } from '../types';
import FullSummaryModal from './FullSummaryModal';
import ReportValue from './shared/ReportValue';
import BookingAndAdvancedSaleSummaryModal from './BookingAndCustomSaleSummaryModal';
import { useLanguage } from '../contexts/LanguageContext';

interface ReportsProps {
  lodgeData: LodgeData;
  settings: Settings;
  useSolidBackground?: boolean;
}

const ReportCard: React.FC<{ title: string; children: React.ReactNode, className?: string, isSolid?: boolean }> = ({ title, children, className = '', isSolid }) => {
    // Only apply interactive/3D classes if NOT solid (solid implies embedded view without hover distractions)
    const interactiveClass = isSolid ? 'bg-brand-light-gray border border-white/10' : 'panel-glass panel-interactive panel-3d';
    
    return (
      <div className={`p-5 rounded-lg transition-shadow duration-300 ${interactiveClass} ${className}`}>
        <h4 className="text-xl font-semibold mb-4 text-brand-cyan font-sans text-glow-cyan border-b border-white/10 pb-3">{title}</h4>
        <div className="space-y-3 text-gray-300">{children}</div>
      </div>
    );
};

const RoomBadge: React.FC<{ name: string; status: 'available' | 'occupied' | 'pending'; className?: string }> = ({ name, status, className = '' }) => {
    let colorClasses = '';
    switch (status) {
        case 'available':
            colorClasses = 'bg-green-500/20 text-green-300 border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.1)]';
            break;
        case 'occupied':
            colorClasses = 'bg-red-500/20 text-red-300 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.1)]';
            break;
        case 'pending':
            colorClasses = 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.1)] animate-pulse';
            break;
    }

    return (
        <span className={`inline-block px-3 py-1 rounded-md text-xs font-bold mr-2 mb-2 transition-all duration-300 hover:scale-105 cursor-default ${colorClasses} ${className}`}>
            {name}
        </span>
    );
};

export const Reports: React.FC<ReportsProps> = ({ lodgeData, settings, useSolidBackground = false }) => {
  const { t } = useLanguage();
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const reportVisibility = settings.reports;

  // Memoize all calculations to prevent re-running on every render
  const { 
    roomSales, 
    roomExpenses, 
    kitchenSales, 
    kitchenExpenses 
  } = lodgeData;

  const roomCalculations = useMemo(() => {
    const totalRoomSales = roomSales.reduce((sum, s) => sum + s.price, 0);
    const totalRoomExpenses = roomExpenses.reduce((sum, e) => sum + e.amount, 0);

    // Detailed list of ALL mobile payments for rooms for accurate sum
    const allRoomMobilePayments = roomSales.reduce((acc, s) => {
        let mobileAmount = 0;
        // Amount from final payment if it was mobile
        if (s.paymentMethod === PaymentMethod.Mobile) {
            mobileAmount += s.price - (s.partialAmountPaid || 0);
        }
        // Amount from partial payment if it was mobile
        if (s.partialPaymentMethod === PaymentMethod.Mobile) {
            mobileAmount += (s.partialAmountPaid || 0);
        }
        if (mobileAmount > 0.001) {
            acc.push({ id: s.id, label: `${s.itemName} (${s.customerName || 'N/A'})`, amount: mobileAmount });
        }
        return acc;
    }, [] as {id: string, label: string, amount: number}[]);

    const totalRoomMobile = allRoomMobilePayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    
    // Pending Payments
    const roomPendingPayments = roomSales.filter(s => s.paymentMethod === PaymentMethod.Pending);
    const totalRoomPending = roomPendingPayments.reduce((sum, s) => sum + (s.price - (s.partialAmountPaid || 0)), 0);
  
    // New Calculations as per specification
    const netRoomRevenue = totalRoomSales;
    const netRoomProfit = totalRoomSales - totalRoomExpenses;
    const roomCashInHand = netRoomProfit - (totalRoomMobile + totalRoomPending);

    const resoldRooms = roomSales.filter(s => s.isResale);
    const checkedOutRooms = roomSales.filter(s => s.status === SaleStatus.CheckedOut);
    const soldRoomIds = new Set(roomSales.map(s => s.itemId));
    const notSoldRooms = lodgeData.rooms.filter(r => !soldRoomIds.has(r.id));

    return { 
        totalRoomSales, 
        totalRoomExpenses, 
        allRoomMobilePayments, 
        totalRoomMobile, 
        roomPendingPayments, 
        totalRoomPending, 
        roomCashInHand, 
        resoldRooms, 
        checkedOutRooms,
        soldRoomIds, 
        notSoldRooms, 
        netRoomRevenue, 
        netRoomProfit
    };
  }, [roomSales, roomExpenses, lodgeData.rooms]);

  const kitchenCalculations = useMemo(() => {
    const totalKitchenSales = kitchenSales.reduce((sum, s) => sum + s.price, 0);
    const totalKitchenExpenses = kitchenExpenses.reduce((sum, e) => sum + e.amount, 0);
    const kitchenMobilePayments = kitchenSales.filter(s => s.paymentMethod === PaymentMethod.Mobile);
    const totalKitchenMobile = kitchenMobilePayments.reduce((sum, s) => sum + s.price, 0);
    const kitchenPendingPayments = kitchenSales.filter(s => s.paymentMethod === PaymentMethod.Pending);
    const totalKitchenPending = kitchenPendingPayments.reduce((sum, s) => sum + s.price, 0);
  
    // New Calculations as per specification
    const netKitchenRevenue = totalKitchenSales;
    const netKitchenProfit = totalKitchenSales - totalKitchenExpenses;
    const kitchenCashInHand = netKitchenProfit - (totalKitchenMobile + totalKitchenPending);

    return { 
        totalKitchenSales, 
        totalKitchenExpenses, 
        kitchenMobilePayments, 
        totalKitchenMobile, 
        kitchenPendingPayments, 
        totalKitchenPending, 
        kitchenCashInHand,
        netKitchenRevenue,
        netKitchenProfit
    };
  }, [kitchenSales, kitchenExpenses]);
  
  const totalAdvancedSales = useMemo(() => {
    return lodgeData.roomSales.filter(s => s.isAdvancedSale).reduce((sum, s) => sum + s.price, 0);
  }, [lodgeData.roomSales]);

  const { totalRoomSales, totalRoomExpenses, allRoomMobilePayments, totalRoomMobile, roomPendingPayments, totalRoomPending, roomCashInHand, resoldRooms, checkedOutRooms, soldRoomIds, notSoldRooms, netRoomRevenue, netRoomProfit } = roomCalculations;
  const { totalKitchenSales, totalKitchenExpenses, kitchenMobilePayments, totalKitchenMobile, kitchenPendingPayments, totalKitchenPending, kitchenCashInHand, netKitchenRevenue, netKitchenProfit } = kitchenCalculations;

  const getSoldRoomStatus = (roomId: string): 'occupied' | 'pending' => {
      const hasPending = roomSales.some(s => s.itemId === roomId && s.paymentMethod === PaymentMethod.Pending);
      return hasPending ? 'pending' : 'occupied';
  };

  return (
    <>
    {isSummaryModalOpen && <FullSummaryModal sales={roomSales} onClose={() => setIsSummaryModalOpen(false)} />}
    {isDetailsModalOpen && <BookingAndAdvancedSaleSummaryModal lodgeData={lodgeData} onClose={() => setIsDetailsModalOpen(false)} />}
    <div className="space-y-8">
      <div className="relative sparkle-effect">
        <h3 className="text-4xl font-bold text-brand-gold font-serif text-scan-effect">{t('business_day')} Report</h3>
      </div>
      
      {/* Rooms Report */}
      <div>
        <h3 className="text-2xl font-semibold text-white mb-4 font-sans tracking-wider">{t('rooms_division')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportVisibility.roomFinancials && <ReportCard title={t('financial_summary')} isSolid={useSolidBackground}>
            <ReportValue label={t('total_room_sales')} value={totalRoomSales} valueColor="text-brand-gold" />
            <ReportValue label={t('total_expenses')} value={totalRoomExpenses > 0 ? -totalRoomExpenses : 0} glowType="negative" valueColor="text-red-400" />
            <ReportValue label={t('total_mobile_payments')} value={totalRoomMobile} valueColor="text-purple-400" />
            <ReportValue label={t('outstanding_pending')} value={totalRoomPending} valueColor="text-amber-400" />
            <ReportValue label={t('net_revenue')} value={netRoomRevenue} valueColor="text-brand-gold" />
            <ReportValue label={t('net_profit')} value={netRoomProfit} isTotal glowType="positive" valueColor="text-brand-gold text-glow-gold" />
            <ReportValue label={t('cash_in_hand')} value={roomCashInHand} isTotal className="bg-brand-cyan/10 p-2 rounded-md" valueColor="text-brand-cyan text-glow-cyan" />
          </ReportCard>}

          {reportVisibility.roomStatus && <ReportCard title={t('room_status')} isSolid={useSolidBackground}>
            <div className="mb-4 bg-brand-cyan/5 border border-brand-cyan/20 p-3 rounded-md">
                <ReportValue label={t('rooms_cleaned')} value={`${checkedOutRooms.length}`} valueColor="text-brand-cyan" />
            </div>
            <div>
              <h5 className="font-bold mb-2 text-gray-200">{t('sold_rooms')} ({soldRoomIds.size})</h5>
              <div className="flex flex-wrap">
                  {soldRoomIds.size > 0 ? [...soldRoomIds].map(id => {
                      const roomName = lodgeData.rooms.find(r => r.id === id)?.name || 'Unknown';
                      const status = getSoldRoomStatus(id);
                      return <RoomBadge key={id} name={roomName} status={status} />;
                  }) : <span className="text-xs text-gray-500">None</span>}
              </div>
            </div>
             <div className="mt-4">
              <h5 className="font-bold mb-2 text-gray-200">{t('resold_rooms')} ({resoldRooms.length})</h5>
              <div className="flex flex-wrap">
                  {resoldRooms.length > 0 ? resoldRooms.map(s => {
                      const status = s.paymentMethod === PaymentMethod.Pending ? 'pending' : 'occupied';
                      return <RoomBadge key={s.id} name={s.itemName} status={status} />;
                  }) : <span className="text-xs text-gray-500">None</span>}
              </div>
            </div>
             <div className="mt-4">
              <h5 className="font-bold mb-2 text-gray-200">{t('not_sold_rooms')} ({notSoldRooms.length})</h5>
              <div className="flex flex-wrap">
                  {notSoldRooms.length > 0 ? notSoldRooms.map(r => (
                      <RoomBadge key={r.id} name={r.name} status="available" />
                  )) : <span className="text-xs text-gray-500">None</span>}
              </div>
            </div>
            <div className="text-center mt-4 border-t border-white/10 pt-3">
              <button onClick={() => setIsSummaryModalOpen(true)} className="font-medium text-sm text-brand-cyan hover:underline hover:text-white transition-colors">
                  {t('view_full_summary')}
              </button>
            </div>
          </ReportCard>}

          {reportVisibility.paymentDetails && <ReportCard title={t('payment_details')} isSolid={useSolidBackground}>
            <div>
              <h5 className="font-bold mb-2 text-gray-200">Room: {t('total_mobile_payments')}</h5>
              {allRoomMobilePayments.length > 0 ? allRoomMobilePayments.map(p => (
                 <ReportValue key={p.id} label={p.label} value={p.amount!} />
              )) : <p className="text-sm text-gray-500">None</p>}
            </div>
             <div className="mt-4">
              <h5 className="font-bold mb-2 text-gray-200">Room: Pending Payments</h5>
              {roomPendingPayments.length > 0 ? roomPendingPayments.map(p => {
                const outstanding = p.price - (p.partialAmountPaid || 0);
                const paidInfo = p.partialAmountPaid ? `($${p.partialAmountPaid.toFixed(2)} paid)` : '';
                return ( <ReportValue key={p.id} label={`${p.itemName} ${paidInfo}`} value={outstanding} /> )
              }) : <p className="text-sm text-gray-500">None</p>}
            </div>
            <div className="mt-4 pt-3 border-t border-white/10">
              <h5 className="font-bold mb-2 text-gray-200">Kitchen: {t('total_mobile_payments')}</h5>
              {kitchenMobilePayments.length > 0 ? kitchenMobilePayments.map(p => (
                 <ReportValue key={p.id} label={`${p.itemName} (${p.customerName})`} value={p.price} />
              )) : <p className="text-sm text-gray-500">None</p>}
            </div>
             <div className="mt-4">
              <h5 className="font-bold mb-2 text-gray-200">Kitchen: Pending Payments</h5>
              {kitchenPendingPayments.length > 0 ? kitchenPendingPayments.map(p => (
                 <ReportValue key={p.id} label={`${p.itemName} (${p.customerName})`} value={p.price} />
              )) : <p className="text-sm text-gray-500">None</p>}
            </div>
          </ReportCard>}
        </div>
      </div>
      
      {/* Kitchen Report */}
      <div className="pt-6 border-t-2 border-white/10">
        <h3 className="text-2xl font-semibold text-white mb-4 font-sans tracking-wider">{t('kitchen_division')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportVisibility.kitchenFinancials && <ReportCard title={t('kitchen_financials')} isSolid={useSolidBackground}>
             <ReportValue label={t('total')} value={totalKitchenSales} valueColor="text-brand-gold"/>
             <ReportValue label={t('total_expenses')} value={totalKitchenExpenses > 0 ? -totalKitchenExpenses : 0} glowType="negative" valueColor="text-red-400" />
             <ReportValue label={t('mobile')} value={totalKitchenMobile} valueColor="text-purple-400" />
             <ReportValue label={t('pending')} value={totalKitchenPending} valueColor="text-amber-400" />
             <ReportValue label={t('net_revenue')} value={netKitchenRevenue} valueColor="text-brand-gold"/>
             <ReportValue label={t('net_profit')} value={netKitchenProfit} isTotal glowType="positive" valueColor="text-brand-gold text-glow-gold"/>
             <ReportValue label={t('cash_in_hand')} value={kitchenCashInHand} isTotal className="bg-brand-cyan/10 p-2 rounded-md" valueColor="text-brand-cyan text-glow-cyan"/>
          </ReportCard>}
          {reportVisibility.supplyReport && <ReportCard title={t('supply_report')} isSolid={useSolidBackground}>
             {lodgeData.inventory.map(item => {
                const supply = (item.stock + item.input) - item.output;
                return <ReportValue key={item.id} label={item.name} value={`${supply} units`} valueColor={supply < lodgeData.settings.lowStockThreshold ? 'text-red-400' : 'text-gray-200'} />
             })}
          </ReportCard>}
          <ReportCard title={t('bookings_adv_sales')} isSolid={useSolidBackground}>
            <ReportValue label={t('active_bookings')} value={`${lodgeData.bookings.length} reservations`} />
            <ReportValue label={t('total_advanced_sales')} value={totalAdvancedSales} valueColor="text-brand-gold" />
            <div className="text-center mt-4 border-t border-white/10 pt-3">
              <button onClick={() => setIsDetailsModalOpen(true)} className="font-medium text-sm text-brand-cyan hover:underline hover:text-white transition-colors">
                  {t('view_all')}
              </button>
            </div>
          </ReportCard>
        </div>
      </div>
    </div>
    </>
  );
};
