
import React, { useState, useMemo } from 'react';
import { LodgeData } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface LowStockAlertProps {
    lodgeData: LodgeData;
}

const LowStockAlert: React.FC<LowStockAlertProps> = ({ lodgeData }) => {
    const { t } = useLanguage();
    const [isDismissed, setIsDismissed] = useState(false);

    const lowStockItems = useMemo(() => {
        const threshold = lodgeData.settings.lowStockThreshold || 10;
        return lodgeData.inventory.filter(item => 
            (item.stock + item.input - item.output) < threshold
        );
    }, [lodgeData.inventory, lodgeData.settings.lowStockThreshold]);

    if (lowStockItems.length === 0 || isDismissed) {
        return null;
    }

    return (
        <div 
            className="p-4 mb-4 rounded-lg bg-amber-900/40 border-2 border-amber-500/50 flex items-center justify-between shadow-lg"
            role="alert"
        >
            <div className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-400 mr-3 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                    <p className="font-bold text-amber-300">{t('low_stock_warning')}</p>
                    <p className="text-sm text-gray-300">
                        {t('items_running_low')} {lowStockItems.map(item => item.name).join(', ')}.
                    </p>
                </div>
            </div>
            <button onClick={() => setIsDismissed(true)} className="text-gray-400 hover:text-white transition-colors" aria-label={t('dismiss_alert')}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    );
};

export default LowStockAlert;
