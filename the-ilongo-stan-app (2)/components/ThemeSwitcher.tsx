
import React, { useState, useEffect, useRef } from 'react';
import { Settings, initialSettings } from '../types';
import { SunIcon, CheckIcon } from './Icons';

interface ThemeSwitcherProps {
    settings: Settings;
    setSettings: React.Dispatch<React.SetStateAction<Settings>>;
}

const colorThemes: { label: string; theme: Settings['layout']['theme']; colors: string[] }[] = [
    { label: 'Gold Class', theme: 'theme-gold', colors: ['#D4AF37', '#00f6ff', '#4f46e5']},
    { label: 'Silver Service', theme: 'theme-silver', colors: ['#C0C0C0', '#4682B4', '#6A5ACD']},
    { label: 'Diamond Tier', theme: 'theme-diamond', colors: ['#FFFFFF', '#AFEEEE', '#E6E6FA']},
    { label: 'Cyberpunk', theme: 'theme-cyberpunk', colors: ['#FF00FF', '#00BFFF', '#8A2BE2']},
    { label: 'Starlight', theme: 'theme-starlight', colors: ['#FFFACD', '#ADD8E6', '#483D8B']},
    { label: 'AI Cyber-Luxe', theme: 'theme-ai', colors: ['#32CD32', '#F0FFFF', '#2C3E50'] },
    { label: 'Custom', theme: 'theme-custom', colors: [] },
];


const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ settings, setSettings }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
    const [customColors, setCustomColors] = useState({
        gold: settings.layout?.customColors?.gold || '#D4AF37',
        cyan: settings.layout?.customColors?.cyan || '#00f6ff',
        purple: settings.layout?.customColors?.purple || '#4f46e5',
    });
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    const handleThemeSelect = (theme: Settings['layout']['theme']) => {
        if (theme === 'theme-custom') {
            setIsCustomModalOpen(true);
        } else {
            setSettings(prev => ({
                ...prev,
                layout: { ...prev.layout, theme, customColors: undefined },
            }));
        }
        setIsOpen(false);
    };
    
    const handleModeSelect = (mode: 'light' | 'dark') => {
        setSettings(prev => ({
            ...prev,
            layout: { ...prev.layout, mode },
        }));
        setIsOpen(false);
    };

    const handleCustomSave = () => {
        setSettings(prev => ({
            ...prev,
            layout: { ...prev.layout, theme: 'theme-custom', customColors },
        }));
        setIsCustomModalOpen(false);
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center space-x-2 py-2 px-4 rounded-md liquid-crystal-button"
            >
                 <SunIcon />
                <span>Appearance</span>
            </button>

            {isOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-lg panel-glass z-50 overflow-hidden divide-y divide-white/10">
                    <div className="p-2">
                        <p className="px-2 py-1 text-xs font-bold text-gray-500">Mode</p>
                        <button onClick={() => handleModeSelect('dark')} className="w-full text-left px-2 py-2 text-sm hover:bg-brand-cyan/10 rounded-md transition-colors flex items-center justify-between">
                            <span className={settings.layout?.mode === 'dark' ? 'font-semibold text-brand-cyan' : 'font-normal text-gray-300'}>Dark</span>
                            {settings.layout?.mode === 'dark' && <CheckIcon className="h-4 w-4 text-brand-cyan" />}
                        </button>
                        <button onClick={() => handleModeSelect('light')} className="w-full text-left px-2 py-2 text-sm hover:bg-brand-cyan/10 rounded-md transition-colors flex items-center justify-between">
                            <span className={settings.layout?.mode === 'light' ? 'font-semibold text-brand-cyan' : 'font-normal text-gray-300'}>Light</span>
                            {settings.layout?.mode === 'light' && <CheckIcon className="h-4 w-4 text-brand-cyan" />}
                        </button>
                    </div>
                     <div className="p-2">
                        <p className="px-2 py-1 text-xs font-bold text-gray-500">Theme</p>
                        {colorThemes.map(t => (
                            <button
                                key={t.theme}
                                onClick={() => handleThemeSelect(t.theme)}
                                className={`w-full text-left px-2 py-2 text-sm hover:bg-brand-cyan/10 rounded-md transition-colors duration-200 flex items-center justify-between ${settings.layout?.theme === t.theme ? 'bg-brand-cyan/10' : ''}`}
                            >
                                <span className={settings.layout?.theme === t.theme ? 'font-semibold text-brand-cyan' : 'font-normal text-gray-300'}>
                                    {t.label}
                                </span>
                                {t.theme !== 'theme-custom' ? (
                                    <div className="flex space-x-1">
                                        {t.colors.map((color, i) => (
                                            <div key={i} className="w-4 h-4 rounded-full border border-black/20" style={{ backgroundColor: color }}></div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex space-x-1">
                                         <div className="w-4 h-4 rounded-full bg-gradient-to-r from-red-500 via-yellow-500 to-blue-500"></div>
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {isCustomModalOpen && (
                <div className="fixed inset-0 bg-brand-dark/50 backdrop-blur-md flex items-center justify-center z-[100]">
                    <div className="w-full max-sm:w-[95%] max-w-sm p-8 rounded-xl panel-glass sparkle-effect">
                        <h3 className="text-2xl font-bold text-brand-gold font-serif mb-6 text-glow-gold">Customize Theme</h3>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="font-semibold text-gray-300">Primary (Gold)</label>
                                <input type="color" value={customColors.gold} onChange={e => setCustomColors(c => ({...c, gold: e.target.value}))} className="w-16 h-10 p-1 bg-brand-gray border border-white/10 rounded-md cursor-pointer" />
                            </div>
                            <div className="flex items-center justify-between">
                                <label className="font-semibold text-gray-300">Accent (Cyan)</label>
                                <input type="color" value={customColors.cyan} onChange={e => setCustomColors(c => ({...c, cyan: e.target.value}))} className="w-16 h-10 p-1 bg-brand-gray border border-white/10 rounded-md cursor-pointer" />
                            </div>
                            <div className="flex items-center justify-between">
                                <label className="font-semibold text-gray-300">Secondary (Purple)</label>
                                <input type="color" value={customColors.purple} onChange={e => setCustomColors(c => ({...c, purple: e.target.value}))} className="w-16 h-10 p-1 bg-brand-gray border border-white/10 rounded-md cursor-pointer" />
                            </div>
                        </div>
                        <div className="mt-8 flex justify-end space-x-4">
                            <button onClick={() => setIsCustomModalOpen(false)} className="py-2 px-5 font-bold rounded-md liquid-crystal-button">Cancel</button>
                            <button onClick={handleCustomSave} className="py-2 px-5 font-bold rounded-md holographic-button">Save & Apply</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ThemeSwitcher;
