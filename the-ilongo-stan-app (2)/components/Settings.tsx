
import React from 'react';
import { Settings, ReportVisibility, initialSettings } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface SettingsProps {
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  currentLang?: any; // Deprecated, ignored in favor of context
  setGlobalLang?: any; // Deprecated, ignored in favor of context
}

const SettingsSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="p-6 rounded-lg panel-glass">
        <h3 className="text-2xl font-semibold mb-4 font-sans text-brand-cyan text-glow-cyan border-b border-brand-cyan/20 pb-2">{title}</h3>
        {children}
    </div>
);

const ThemeButton: React.FC<{
    label: string,
    theme: Settings['layout']['theme'],
    activeTheme: Settings['layout']['theme'],
    onClick: (theme: Settings['layout']['theme']) => void,
    colors: string[]
}> = ({ label, theme, activeTheme, onClick, colors }) => (
    <button
        onClick={() => onClick(theme)}
        className={`w-full p-3 rounded-lg border-2 transition-all duration-300 transform hover:scale-105 ${
            activeTheme === theme ? 'border-brand-cyan shadow-lg shadow-brand-cyan/20' : 'border-gray-600 hover:border-gray-400'
        }`}
    >
        <div className="flex items-center justify-between">
            <span className="font-semibold">{label}</span>
            <div className="flex space-x-2">
                {colors.map((color, i) => (
                    <div key={i} className="w-5 h-5 rounded-full border border-black/20" style={{ backgroundColor: color }}></div>
                ))}
            </div>
        </div>
    </button>
);


const SettingsComponent: React.FC<SettingsProps> = ({ settings, setSettings }) => {
    const { language, setLanguage, t } = useLanguage();

    const handleModeChange = (mode: 'light' | 'dark') => {
        setSettings(prev => ({
            ...prev,
            layout: { ...(prev.layout || initialSettings.layout), mode }
        }));
    };
    
    const handleThemeChange = (theme: Settings['layout']['theme']) => {
        setSettings(prev => ({
            ...prev,
            layout: { ...(prev.layout || initialSettings.layout), theme }
        }));
    };

    const handleLanguageChange = (newLang: 'en' | 'sw') => {
        setLanguage(newLang);
        setSettings(prev => ({ ...prev, language: newLang }));
    };

    const handleBackgroundTypeChange = (type: 'default' | 'color' | 'image') => {
        const currentBg = settings.background || initialSettings.background;
        if (type === 'default') {
            setSettings(prev => ({ ...prev, background: { type: 'default', value: initialSettings.background.value } }));
        } else if (type === 'color') {
            setSettings(prev => ({ ...prev, background: { type: 'color', value: currentBg.type === 'color' ? currentBg.value : '#020010' } }));
        } else { // type === 'image'
            setSettings(prev => ({ ...prev, background: { type: 'image', value: currentBg.type === 'image' ? currentBg.value : '' } }));
        }
    };
    
    const handleBackgroundColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSettings(prev => ({ ...prev, background: { type: 'color', value: e.target.value }}));
    };

    const handleBackgroundImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSettings(prev => ({...prev, background: {type: 'image', value: reader.result as string}}));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleReportVisibilityChange = (reportKey: keyof ReportVisibility) => {
        setSettings(prev => ({
            ...prev,
            reports: {
                ...prev.reports,
                [reportKey]: !prev.reports[reportKey]
            }
        }));
    };

    const themes: { label: string; theme: Settings['layout']['theme']; colors: string[] }[] = [
        { label: 'Gold Class', theme: 'theme-gold', colors: ['#D4AF37', '#00f6ff', '#4f46e5']},
        { label: 'Silver Service', theme: 'theme-silver', colors: ['#C0C0C0', '#4682B4', '#6A5ACD']},
        { label: 'Diamond Tier', theme: 'theme-diamond', colors: ['#FFFFFF', '#AFEEEE', '#E6E6FA']},
        { label: 'Cyberpunk', theme: 'theme-cyberpunk', colors: ['#FF00FF', '#00BFFF', '#8A2BE2']},
        { label: 'Starlight', theme: 'theme-starlight', colors: ['#FFFACD', '#ADD8E6', '#483D8B']},
        { label: 'AI Cyber-Luxe', theme: 'theme-ai', colors: ['#32CD32', '#F0FFFF', '#2C3E50'] },
    ];
    
    // These keys are fixed in types, so we map them to translations for display
    const reportOptions: { key: keyof ReportVisibility, labelKey: string }[] = [
        { key: 'roomFinancials', labelKey: 'financial_summary' },
        { key: 'roomStatus', labelKey: 'room_status' },
        { key: 'paymentDetails', labelKey: 'payment_details' },
        { key: 'kitchenFinancials', labelKey: 'kitchen_financials' },
        { key: 'supplyReport', labelKey: 'supply_report' },
    ];

    const isSpecialTheme = settings.layout?.theme && ['theme-cyberpunk', 'theme-starlight', 'theme-ai'].includes(settings.layout.theme);
    const isDarkMode = settings.layout?.mode === 'dark';
    const isBackgroundCustomizationDisabled = !isDarkMode || isSpecialTheme;


    return (
        <div className="space-y-8">
            {/* Language Section */}
            <SettingsSection title={t('language')}>
                <div className="flex items-center space-x-4">
                    <button onClick={() => handleLanguageChange('en')} className={`px-6 py-3 rounded-md font-bold transition-all ${language === 'en' ? 'bg-brand-gold text-brand-dark shadow-lg' : 'bg-brand-dark border border-white/20 text-gray-300 hover:bg-brand-light-gray'}`}>
                        English
                    </button>
                    <button onClick={() => handleLanguageChange('sw')} className={`px-6 py-3 rounded-md font-bold transition-all ${language === 'sw' ? 'bg-brand-gold text-brand-dark shadow-lg' : 'bg-brand-dark border border-white/20 text-gray-300 hover:bg-brand-light-gray'}`}>
                        Kiswahili
                    </button>
                </div>
            </SettingsSection>

            <SettingsSection title={t('lodge_ui_layout')}>
                <div className="space-y-6">
                    <div>
                        <h4 className="font-semibold text-gray-300 mb-2">{t('mode')}</h4>
                         <div className="flex items-center space-x-4">
                            <button onClick={() => handleModeChange('dark')} className={`liquid-crystal-button px-4 py-2 rounded-md ${settings.layout?.mode === 'dark' ? 'active' : ''}`}>{t('dark_mode')}</button>
                            <button onClick={() => handleModeChange('light')} className={`liquid-crystal-button px-4 py-2 rounded-md ${settings.layout?.mode === 'light' ? 'active' : ''}`}>{t('light_mode')}</button>
                        </div>
                    </div>
                    <div className="pt-6 border-t border-white/10">
                         <h4 className="font-semibold text-gray-300 mb-2">{t('color_theme')}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {themes.map(th => (
                                <ThemeButton 
                                    key={th.theme}
                                    label={th.label} // Themes are proper names, can stay
                                    theme={th.theme}
                                    activeTheme={settings.layout?.theme}
                                    onClick={handleThemeChange}
                                    colors={th.colors}
                                />
                        ))}
                        </div>
                    </div>
                </div>
            </SettingsSection>
            
            <SettingsSection title={t('lodge_background')}>
                 <div className={`transition-opacity duration-300 ${isBackgroundCustomizationDisabled ? 'opacity-60' : ''}`}>
                    {!isDarkMode && (
                        <div className="p-3 mb-4 text-center bg-brand-dark/30 rounded-lg border border-white/10">
                            <p className="font-semibold text-gray-400">{t('background_note')}</p>
                        </div>
                    )}
                    {isSpecialTheme && isDarkMode && (
                        <div className="p-3 mb-4 text-center bg-brand-dark/30 rounded-lg border border-brand-cyan/20">
                            <p className="font-semibold text-brand-cyan">{t('special_theme_note')}</p>
                        </div>
                    )}
                    <div className={`space-y-4 ${isBackgroundCustomizationDisabled ? 'pointer-events-none' : ''}`}>
                        <div className="flex items-center space-x-4">
                            <button onClick={() => handleBackgroundTypeChange('default')} className={`liquid-crystal-button px-4 py-2 rounded-md ${settings.background.type === 'default' ? 'active' : ''}`}>Default</button>
                            <button onClick={() => handleBackgroundTypeChange('color')} className={`liquid-crystal-button px-4 py-2 rounded-md ${settings.background.type === 'color' ? 'active' : ''}`}>{t('solid_color')}</button>
                            <button onClick={() => handleBackgroundTypeChange('image')} className={`liquid-crystal-button px-4 py-2 rounded-md ${settings.background.type === 'image' ? 'active' : ''}`}>{t('custom_image')}</button>
                        </div>

                        {settings.background.type === 'color' && (
                            <div className="flex items-center space-x-3">
                                <label htmlFor="bg-color-picker" className="font-semibold">{t('choose_color')}</label>
                                <input id="bg-color-picker" type="color" value={settings.background.value} onChange={handleBackgroundColorChange} className="w-16 h-10 p-1 bg-brand-gray border border-white/10 rounded-md cursor-pointer"/>
                            </div>
                        )}
                        {settings.background.type === 'image' && (
                            <div>
                                <label htmlFor="bg-image-picker" className="font-semibold block mb-2">{t('upload_image')}</label>
                                <input id="bg-image-picker" type="file" accept="image/*" onChange={handleBackgroundImageChange} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-cyan/20 file:text-brand-cyan hover:file:bg-brand-cyan/30 cursor-pointer"/>
                            </div>
                        )}
                    </div>
                 </div>
            </SettingsSection>

            <SettingsSection title={t('lodge_report_config')}>
                <p className="text-gray-400 mb-4 text-sm">{t('report_config_desc')}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    {reportOptions.map(opt => (
                        <label key={opt.key} className="flex items-center space-x-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.reports[opt.key]}
                                onChange={() => handleReportVisibilityChange(opt.key)}
                                className="h-5 w-5 rounded bg-brand-gray border-brand-cyan/50 text-brand-cyan focus:ring-brand-cyan/50"
                            />
                            <span className="text-gray-300">{t(opt.labelKey as any)}</span>
                        </label>
                    ))}
                </div>
            </SettingsSection>
            
            <SettingsSection title={t('operational_settings')}>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="low-stock-threshold" className="font-semibold text-gray-300">{t('low_stock_threshold')}</label>
                        <div className="flex items-center space-x-4 mt-2">
                            <input
                                id="low-stock-threshold"
                                type="number"
                                value={settings.lowStockThreshold}
                                onChange={(e) => {
                                    const value = parseInt(e.target.value, 10);
                                    setSettings(prev => ({ ...prev, lowStockThreshold: isNaN(value) || value < 0 ? 0 : value }));
                                }}
                                className="w-24 px-3 py-2 rounded-md input-glow"
                                min="0"
                            />
                            <p className="text-gray-400 text-sm">{t('low_stock_desc')}</p>
                        </div>
                    </div>
                    
                    <div>
                        <label htmlFor="tax-rate" className="font-semibold text-gray-300">{t('tax_rate')}</label>
                        <div className="flex items-center space-x-4 mt-2">
                            <input
                                id="tax-rate"
                                type="number"
                                value={settings.taxRate ?? 18} 
                                onChange={(e) => {
                                    const value = parseFloat(e.target.value);
                                    setSettings(prev => ({ ...prev, taxRate: isNaN(value) || value < 0 ? 0 : value }));
                                }}
                                className="w-24 px-3 py-2 rounded-md input-glow"
                                min="0"
                                step="0.1"
                            />
                            <span className="text-gray-300 font-bold">%</span>
                            <p className="text-gray-400 text-sm">Used for EFT Tax calculation.</p>
                        </div>
                    </div>
                </div>
            </SettingsSection>
        </div>
    );
};

export default SettingsComponent;
