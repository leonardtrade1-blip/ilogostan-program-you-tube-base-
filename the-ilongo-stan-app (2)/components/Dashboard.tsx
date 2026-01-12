
import React, { useState, useEffect } from 'react';
import { User, AccountType, AppData, LodgeData, Settings, DailyReportSummary } from '../types';
import AdminDashboard from './AdminDashboard';
import EmployeeDashboard from './EmployeeDashboard';
import ManagerDashboard from './ManagerDashboard';
import UserPanel from './UserPanel';
import { useLanguage } from '../contexts/LanguageContext';
import { CloudDownloadIcon } from './Icons';
import { ChronologicalDesyncAlert, ChronologicalResolutionModal, useChronologicalAnalysis } from './ChronologicalSync';
import Logo from './Logo';

interface DashboardProps {
  currentUser: User;
  onLogout: () => void;
  allUsers: User[];
  setAllUsers: React.Dispatch<React.SetStateAction<User[]>>;
  appData: AppData;
  setAppData: React.Dispatch<React.SetStateAction<AppData>>;
  selectedLodgeIdForAdmin: string | null;
  setSelectedLodgeIdForAdmin: React.Dispatch<React.SetStateAction<string | null>>;
  onProfileUpdate: (userId: string, displayName: string, profilePicture: string) => void;
  onLodgeSwitch: (lodgeId: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  currentUser, 
  onLogout, 
  allUsers, 
  setAllUsers, 
  appData, 
  setAppData, 
  selectedLodgeIdForAdmin, 
  setSelectedLodgeIdForAdmin,
  onProfileUpdate,
  onLodgeSwitch
}) => {
  const { language, setLanguage, t } = useLanguage();
  const [isUserPanelOpen, setIsUserPanelOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  const activeLodgeId = (currentUser.type === AccountType.Admin) ? selectedLodgeIdForAdmin : currentUser.lodgeId;
  const activeLodge = activeLodgeId ? appData.lodgeData[activeLodgeId] : null;
  
  const { isOutdated } = useChronologicalAnalysis(activeLodge || { 
      currentBusinessDay: new Date().toISOString().split('T')[0],
      historicalReports: [] 
  } as any);

  const currentLodgeName = activeLodgeId ? appData.lodges.find(l => l.id === activeLodgeId)?.name : 'Unassigned';
  const currentBusinessDay = activeLodge?.currentBusinessDay;
  const formattedBusinessDay = currentBusinessDay 
    ? new Date(currentBusinessDay + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'N/A';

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
    
  const handleSettingsUpdate = (update: Settings | ((prev: Settings) => Settings)) => {
    if (!activeLodgeId) return;
    setAppData(prevAppData => {
        const currentSettings = prevAppData.lodgeData[activeLodgeId].settings;
        const nextSettings = typeof update === 'function' ? update(currentSettings) : update;
        
        const updatedLodgeData = { ...prevAppData.lodgeData[activeLodgeId], settings: nextSettings };
        return {
          ...prevAppData,
          lodgeData: {
            ...prevAppData.lodgeData,
            [activeLodgeId]: updatedLodgeData
          }
        };
      });
  };

  const handlePasswordChange = (userId: string, newPass: string): boolean => {
    setAllUsers(prevUsers => 
      prevUsers.map(user => 
        user.id === userId ? { ...user, password: newPass } : user
      )
    );
    return true;
  };

  const handleSyncAdvance = (report: DailyReportSummary) => {
    if (!activeLodgeId) return;
    setAppData(prev => {
        const lodge = prev.lodgeData[activeLodgeId];
        const nextDate = new Date(lodge.currentBusinessDay + 'T00:00:00');
        nextDate.setDate(nextDate.getDate() + 1);
        
        return {
            ...prev,
            lodgeData: {
                ...prev.lodgeData,
                [activeLodgeId]: {
                    ...lodge,
                    historicalReports: [...lodge.historicalReports, report],
                    currentBusinessDay: nextDate.toISOString().split('T')[0]
                }
            }
        };
    });
  };

  const renderDashboardContent = () => {
    if (currentUser.type === AccountType.Admin) {
      return <AdminDashboard 
        allUsers={allUsers} 
        setAllUsers={setAllUsers} 
        appData={appData} 
        setAppData={setAppData}
        selectedLodgeId={selectedLodgeIdForAdmin}
        setSelectedLodgeId={setSelectedLodgeIdForAdmin}
        lang={language}
        setLang={setLanguage}
      />;
    }

    if (!currentUser.lodgeId || !appData.lodgeData[currentUser.lodgeId]) {
      return (
        <div className="text-center p-10 panel-glass rounded-lg">
          <h2 className="text-2xl font-bold text-yellow-400">Assignment Pending</h2>
          <p className="mt-4 text-gray-300">
            Your account is verified, but you have not yet been assigned to a lodge.
            <br />
            Please contact an administrator to get access to your lodge's dashboard.
          </p>
        </div>
      );
    }

    const setLodgeData = (updateFn: (prevLodgeData: LodgeData) => LodgeData) => {
      setAppData(prevAppData => {
        const newLodgeData = updateFn(prevAppData.lodgeData[currentUser.lodgeId!]);
        return {
          ...prevAppData,
          lodgeData: {
            ...prevAppData.lodgeData,
            [currentUser.lodgeId!]: newLodgeData
          }
        };
      });
    };

    if (currentUser.type === AccountType.Manager) {
      return <ManagerDashboard 
        appData={appData}
        setAppData={setAppData}
        currentUser={currentUser} 
        allUsers={allUsers}
        lang={language}
      />;
    }
    
    if (currentUser.type === AccountType.Employee && activeLodge) {
      return <EmployeeDashboard 
        lodgeData={activeLodge}
        setLodgeData={setLodgeData} 
        currentUser={currentUser}
        lang={language}
      />;
    }

    return null;
  };

  return (
    <div className="w-full rounded-xl overflow-hidden flex flex-col">
        {isOutdated && <ChronologicalDesyncAlert onClick={() => setIsSyncModalOpen(true)} />}
        
        {isSyncModalOpen && activeLodge && (
            <ChronologicalResolutionModal 
                lodgeData={activeLodge}
                currentUser={currentUser}
                onAdvance={handleSyncAdvance}
                onManualEntry={(date) => setIsSyncModalOpen(false)}
            />
        )}

        <UserPanel
            isOpen={isUserPanelOpen}
            onClose={() => setIsUserPanelOpen(false)}
            currentUser={currentUser}
            onLogout={onLogout}
            settings={activeLodge ? activeLodge.settings : null}
            setSettings={handleSettingsUpdate}
            onPasswordChange={handlePasswordChange}
            onProfileUpdate={onProfileUpdate}
            onLodgeSwitch={onLodgeSwitch}
            lodges={appData.lodges}
            lang={language}
            setLang={setLanguage}
        />
      <header className="flex justify-between items-center p-6 relative sparkle-effect border-b border-white/10">
        <div className="flex items-center space-x-4">
            <button
                onClick={() => setIsUserPanelOpen(true)}
                className="text-gray-300 hover:text-brand-cyan transition-colors"
                aria-label="Open User Menu"
            >
              <div className="w-12 h-12 hex-frame-glow">
                {currentUser.profilePicture ? (
                    <img src={currentUser.profilePicture} alt="User Avatar" className="h-full w-full object-cover hex-frame" />
                ) : (
                    <div className="h-full w-full bg-brand-purple flex items-center justify-center font-bold text-2xl hex-frame">
                        {(currentUser.displayName || currentUser.name).charAt(0).toUpperCase()}
                    </div>
                )}
              </div>
            </button>
            <div className="flex items-center gap-4">
                <Logo className="w-10 h-10 shadow-lg rounded-lg border border-brand-gold/30" />
                <div>
                    <h1 className="text-4xl font-black text-brand-gold font-serif uppercase text-scan-effect">{t('app_name')}</h1>
                    <p className="text-sm text-gray-300 font-sans tracking-wider mt-1">
                        {t('welcome')}, <span className="font-bold text-brand-cyan">{currentUser.displayName || currentUser.name}</span>
                        {currentUser.type !== AccountType.Admin && 
                          <>
                            <span className="text-gray-400"> | {t('lodge')}: <span className="font-semibold text-brand-gold">{currentLodgeName}</span></span>
                            <span className="text-gray-400"> | {t('business_day')}: <span className={`font-semibold ${isOutdated ? 'text-red-400 animate-pulse' : 'text-brand-gold'}`}>{formattedBusinessDay}</span></span>
                          </>
                        }
                    </p>
                </div>
            </div>
        </div>
        
        {deferredPrompt && (
            <button 
                onClick={handleInstallClick}
                className="hidden md:flex items-center gap-2 px-4 py-2 bg-brand-cyan/20 border border-brand-cyan/50 text-brand-cyan rounded-md hover:bg-brand-cyan/30 hover:shadow-[0_0_15px_rgba(8,145,178,0.4)] transition-all animate-pulse-glow"
            >
                <CloudDownloadIcon className="h-5 w-5" />
                <span className="font-bold text-sm tracking-wider">INSTALL APP SYSTEM</span>
            </button>
        )}
      </header>
      <main className="p-4 md:p-6 flex-grow">
        {renderDashboardContent()}
      </main>
    </div>
  );
};

export default Dashboard;
