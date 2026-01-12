
import React, { useState, useEffect } from 'react';
import { User, Settings, Lodge, AccountType } from '../types';
import ThemeSwitcher from './ThemeSwitcher';
import { KeyIcon, UserCircleIcon, EditIcon, LogoutIcon, CloudDownloadIcon } from './Icons';
import PasswordChangeModal from './PasswordChangeModal';
import ProfileEditModal from './ProfileEditModal';
import { Language } from '../utils/translations';
import { useLanguage } from '../contexts/LanguageContext';

interface UserPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onLogout: () => void;
  settings: Settings | null;
  setSettings: (newSettings: Settings) => void;
  onPasswordChange: (userId: string, newPass: string) => boolean;
  onProfileUpdate: (userId: string, displayName: string, profilePicture: string) => void;
  onLodgeSwitch?: (lodgeId: string) => void;
  lodges?: Lodge[];
  lang: Language;
  setLang: (lang: Language) => void;
}

const UserPanel: React.FC<UserPanelProps> = ({ 
  isOpen, 
  onClose, 
  currentUser, 
  onLogout, 
  settings, 
  setSettings, 
  onPasswordChange, 
  onProfileUpdate, 
  onLodgeSwitch,
  lodges,
  lang, 
  setLang 
}) => {
  const { t } = useLanguage();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  // Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted the install prompt');
      }
      setDeferredPrompt(null);
    });
  };

  const isMultiLodgeUser = currentUser.type === AccountType.Admin || currentUser.type === AccountType.Manager;

  const panelClasses = `fixed top-0 left-0 h-full w-full max-w-xs z-[60] panel-glass shadow-2xl transition-transform duration-300 ease-in-out flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`;
  const backdropClasses = `fixed inset-0 bg-brand-dark/30 z-50 transition-opacity duration-300 ease-in-out ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`;
  
  return (
    <>
      <div className={backdropClasses} onClick={onClose} aria-hidden="true" />
      <div className={panelClasses} role="dialog" aria-modal="true" aria-labelledby="user-panel-title">
        <div className="flex-grow overflow-y-auto custom-scrollbar">
            <div className="p-6 border-b border-white/10 text-center flex flex-col items-center space-y-2">
                <div className="w-28 h-28 hex-frame-glow">
                  {currentUser.profilePicture ? (
                      <img src={currentUser.profilePicture} alt="Profile" className="h-full w-full object-cover hex-frame" />
                  ) : (
                      <div className="h-full w-full bg-brand-purple/20 flex items-center justify-center hex-frame">
                          <UserCircleIcon className="h-20 w-20 text-brand-cyan/50" />
                      </div>
                  )}
                </div>
                <h2 id="user-panel-title" className="text-2xl font-bold text-brand-gold text-glow-gold">{currentUser.displayName || currentUser.name}</h2>
                <p className="text-sm text-brand-cyan tracking-widest">{currentUser.type}</p>
            </div>
            
            <div className="p-4 space-y-6">
                {/* 1. USER CONTROLS */}
                <section className="space-y-3">
                    <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] px-2">{t('user_controls')}</h3>
                    
                    {deferredPrompt && (
                        <button 
                            onClick={handleInstallClick}
                            className="w-full flex items-center space-x-3 py-3 px-4 rounded-md holographic-button-green mb-2"
                        >
                            <CloudDownloadIcon className="h-5 w-5" />
                            <span className="text-xs font-bold uppercase">{t('add')} System Link</span>
                        </button>
                    )}

                    <button 
                        onClick={() => setIsProfileModalOpen(true)}
                        className="w-full flex items-center space-x-3 py-3 px-4 rounded-md liquid-crystal-button text-xs font-bold uppercase"
                    >
                        <EditIcon />
                        <span>{t('edit_profile')}</span>
                    </button>
                    <button 
                        onClick={() => setIsPasswordModalOpen(true)}
                        className="w-full flex items-center space-x-3 py-3 px-4 rounded-md liquid-crystal-button text-xs font-bold uppercase"
                    >
                        <KeyIcon className="h-5 w-5" />
                        <span>{t('change_password')}</span>
                    </button>
                </section>

                {/* 2. CHANGE LODGE (Admins & Managers Only) */}
                {isMultiLodgeUser && lodges && lodges.length > 1 && (
                    <section className="space-y-3 pt-4 border-t border-white/10">
                        <h3 className="text-[10px] font-black text-brand-gold uppercase tracking-[0.3em] px-2">{t('tab_change_lodge')}</h3>
                        <p className="text-[9px] text-gray-500 px-2 uppercase font-bold italic mb-2">{t('select_lodge_to_work')}</p>
                        <div className="space-y-2">
                            {lodges.map(lodge => {
                                const isActive = lodge.id === currentUser.lodgeId;
                                return (
                                    <button 
                                        key={lodge.id}
                                        onClick={() => onLodgeSwitch && onLodgeSwitch(lodge.id)}
                                        className={`w-full text-left px-4 py-3 rounded-md text-xs font-bold uppercase transition-all border flex justify-between items-center ${
                                            isActive 
                                                ? 'bg-brand-gold text-brand-dark border-brand-gold shadow-[0_0_10px_rgba(212,175,55,0.3)]' 
                                                : 'bg-brand-dark/50 text-gray-400 border-white/5 hover:border-brand-gold/40 hover:text-white'
                                        }`}
                                    >
                                        <span className="truncate pr-2">{lodge.name}</span>
                                        {isActive && <span className="text-[8px] bg-white/20 px-1.5 py-0.5 rounded ml-auto">{t('current_active')}</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                )}
                
                {/* 3. SETTINGS */}
                <section className="pt-4 border-t border-white/10 space-y-4">
                     <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] px-2">{t('settings')}</h3>
                     <div className="space-y-3">
                        <div className="flex space-x-2 px-2">
                            <button onClick={() => setLang('en')} className={`flex-1 py-2 rounded-md text-xs font-black uppercase tracking-tighter border ${lang === 'en' ? 'bg-brand-gold text-brand-dark border-brand-gold' : 'bg-brand-dark border-white/20 text-gray-300'}`}>EN</button>
                            <button onClick={() => setLang('sw')} className={`flex-1 py-2 rounded-md text-xs font-black uppercase tracking-tighter border ${lang === 'sw' ? 'bg-brand-gold text-brand-dark border-brand-gold' : 'bg-brand-dark border-white/20 text-gray-300'}`}>SW</button>
                        </div>
                        {settings && (
                            <div className="px-2">
                                <ThemeSwitcher
                                    settings={settings} 
                                    setSettings={setSettings}
                                />
                            </div>
                        )}
                     </div>
                </section>
            </div>
        </div>
        <div className="flex-shrink-0 p-4 border-t border-white/10">
            <button 
                onClick={onLogout} 
                className="w-full py-4 px-5 font-black text-xs uppercase tracking-[0.2em] rounded-md holographic-button-red flex items-center justify-center space-x-2"
            >
                <LogoutIcon className="h-5 w-5" />
                <span>{t('logout')}</span>
            </button>
        </div>
      </div>
      {isPasswordModalOpen && (
        <PasswordChangeModal 
            currentUser={currentUser}
            onClose={() => setIsPasswordModalOpen(false)}
            onPasswordChange={onPasswordChange}
        />
      )}
      {isProfileModalOpen && (
        <ProfileEditModal 
            currentUser={currentUser}
            onClose={() => setIsProfileModalOpen(false)}
            onUpdate={onProfileUpdate}
        />
      )}
    </>
  );
};

export default UserPanel;
