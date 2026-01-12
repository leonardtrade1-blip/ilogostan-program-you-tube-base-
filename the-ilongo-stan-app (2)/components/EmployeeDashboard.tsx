
import React, { useState } from 'react';
import { LodgeData, User } from '../types';
import RoomManagement from './RoomManagement';
import KitchenManagement from './KitchenManagement';
import { Reports } from './Reports';
import LowStockAlert from './LowStockAlert';
import { t, Language } from '../utils/translations';

interface EmployeeDashboardProps {
  lodgeData: LodgeData;
  setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
  currentUser: User;
  hideLowStockAlert?: boolean;
  lang: Language;
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ lodgeData, setLodgeData, currentUser, hideLowStockAlert = false, lang }) => {
  const [activeTab, setActiveTab] = useState<'rooms' | 'kitchen' | 'reports'>('rooms');

  const renderContent = () => {
    switch (activeTab) {
      case 'rooms':
        return <RoomManagement lodgeData={lodgeData} setLodgeData={setLodgeData} currentUser={currentUser} />;
      case 'kitchen':
        return <KitchenManagement lodgeData={lodgeData} setLodgeData={setLodgeData} currentUser={currentUser} />;
      case 'reports':
        return <Reports lodgeData={lodgeData} settings={lodgeData.settings} />;
      default:
        return null;
    }
  };

  const getTabClass = (tabName: 'rooms' | 'kitchen' | 'reports') => {
    return `relative py-3 px-6 font-bold tracking-wider text-lg transition-all duration-300 outline-none transform hover:-translate-y-1 ${
      activeTab === tabName 
        ? 'text-brand-cyan text-glow-cyan' 
        : 'text-gray-500 hover:text-gray-200'
    }`;
  };

  return (
    <div className="w-full">
      {!hideLowStockAlert && <LowStockAlert lodgeData={lodgeData} />}
      <div className="flex border-b-2 border-white/10 mb-4">
        <button onClick={() => setActiveTab('rooms')} className={getTabClass('rooms')}>
          {t('tab_rooms', lang)}
          {activeTab === 'rooms' && <span className="absolute bottom-[-2px] left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent rounded-t-full shadow-[0_0_15px_2px] shadow-brand-cyan blur-[2px]"></span>}
        </button>
        <button onClick={() => setActiveTab('kitchen')} className={getTabClass('kitchen')}>
          {t('tab_kitchen', lang)}
           {activeTab === 'kitchen' && <span className="absolute bottom-[-2px] left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent rounded-t-full shadow-[0_0_15px_2px] shadow-brand-cyan blur-[2px]"></span>}
        </button>
        <button onClick={() => setActiveTab('reports')} className={getTabClass('reports')}>
          {t('tab_reports', lang)}
           {activeTab === 'reports' && <span className="absolute bottom-[-2px] left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-cyan to-transparent rounded-t-full shadow-[0_0_15px_2px] shadow-brand-cyan blur-[2px]"></span>}
        </button>
      </div>
      <div className="p-4 rounded-lg min-h-[60vh]">
        {renderContent()}
      </div>
    </div>
  );
};

export default EmployeeDashboard;
