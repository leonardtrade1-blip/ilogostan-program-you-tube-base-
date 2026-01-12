
import React from 'react';
import { LodgeData } from '../types';
import { getRoomStatus } from '../utils/helpers';
import { useLanguage } from '../contexts/LanguageContext';

interface RealTimeOverviewProps {
  lodgeData: LodgeData;
}

const RealTimeOverview: React.FC<RealTimeOverviewProps> = ({ lodgeData }) => {
  const { t } = useLanguage();

  return (
    <div className="p-6 rounded-lg panel-glass">
      <h3 className="text-2xl font-semibold mb-4 font-sans text-brand-cyan text-glow-cyan">{t('real_time_lodge_overview')}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {lodgeData.rooms.map(room => {
          const { status, isPending, booking } = getRoomStatus(room, lodgeData, lodgeData.currentBusinessDay);
          
          let bgColor = 'bg-green-500/20';
          let textColor = 'text-green-300';
          let borderColor = 'border-green-500/30';
          let statusText: string = t('avail');
          
          const today = new Date().toISOString().split('T')[0];
          const isCheckinToday = booking ? new Date(booking.checkInDate).toISOString().split('T')[0] === today : false;


          if (status === 'Sold') {
            bgColor = isPending ? 'bg-amber-500/20' : 'bg-red-500/20';
            textColor = isPending ? 'text-amber-300' : 'text-red-300';
            borderColor = isPending ? 'border-amber-500/30' : 'border-red-500/30';
            statusText = isPending ? t('pending_payment') : t('occupied');
          } else if (status === 'Booked') {
            bgColor = isCheckinToday ? 'bg-blue-500/20' : 'bg-yellow-500/20';
            textColor = isCheckinToday ? 'text-blue-300' : 'text-yellow-300';
            borderColor = isCheckinToday ? 'border-blue-500/30' : 'border-yellow-500/30';
            statusText = isCheckinToday ? t('arrival_today') : t('book');
          }
          
          return (
            <div key={room.id} className={`p-3 rounded-lg border-2 ${bgColor} ${borderColor} flex flex-col items-center justify-center aspect-square transition-all duration-300 relative panel-interactive panel-3d`}>
              <h4 className="text-lg font-bold text-white text-center leading-tight">{room.name}</h4>
              <p className={`font-bold text-sm ${textColor} mt-1`}>{statusText}</p>
            </div>
          );
        })}
      </div>
      <div className="flex justify-center items-center flex-wrap gap-x-6 gap-y-2 mt-6 text-xs text-gray-400">
        <div className="flex items-center space-x-2"><div className="w-3 h-3 rounded-full bg-green-500/50"></div><span>{t('avail')}</span></div>
        <div className="flex items-center space-x-2"><div className="w-3 h-3 rounded-full bg-red-500/50"></div><span>{t('occupied')}</span></div>
        <div className="flex items-center space-x-2"><div className="w-3 h-3 rounded-full bg-amber-500/50"></div><span>{t('pending_payment')}</span></div>
        <div className="flex items-center space-x-2"><div className="w-3 h-3 rounded-full bg-yellow-500/50"></div><span>{t('book')}</span></div>
        <div className="flex items-center space-x-2"><div className="w-3 h-3 rounded-full bg-blue-500/50"></div><span>{t('arrival_today')}</span></div>
      </div>
    </div>
  );
};

export default RealTimeOverview;
