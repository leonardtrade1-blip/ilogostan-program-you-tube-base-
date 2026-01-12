
import React, { useState, useEffect, useMemo } from 'react';
import { User, AccountType, AppData, initialSettings, Settings, LodgeData } from './types';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import { initialData, defaultYesterdayBalanceConfig } from './constants';
import Notification from './components/Notification';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';

const AppContent: React.FC = () => {
  const { language } = useLanguage();
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<'login' | 'register' | 'dashboard'>('login');
  const [notification, setNotification] = useState<string>('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const savedUsers = localStorage.getItem('ilongo_users');
      return savedUsers ? JSON.parse(savedUsers) : [
        { id: '1', name: 'leonard', password: '111', type: AccountType.Admin, verified: true, displayName: 'Leonard Stan', profilePicture: '' },
        { id: '2', name: 'manager1', password: '333', type: AccountType.Manager, verified: true, lodgeId: 'lodge1', displayName: 'Manager One', profilePicture: '' },
        { id: '3', name: 'employee1', password: '222', type: AccountType.Employee, verified: true, lodgeId: 'lodge1', displayName: 'Employee One', profilePicture: '' },
        { id: '4', name: 'new_employee', password: 'password123', type: AccountType.Employee, verified: false },
      ];
    } catch (e) {
      console.error("Error parsing users:", e);
      return [];
    }
  });

  const [appData, setAppData] = useState<AppData>(() => {
     try {
       const savedData = localStorage.getItem('ilongo_appData');
       const today = new Date().toISOString().split('T')[0];
       
       if (savedData) {
         const parsed = JSON.parse(savedData);
         if (parsed && parsed.lodges && parsed.lodgeData) {
           Object.keys(parsed.lodgeData).forEach(lodgeId => {
             const lodge = parsed.lodgeData[lodgeId];
             
             // Migration/Fix: If no reports exist, force business day to align with device clock
             if (!lodge.historicalReports || lodge.historicalReports.length === 0) {
                lodge.currentBusinessDay = today;
             }

             // Robust check to ensure settings is always an object and never a function (bug fix)
             if (typeof lodge.settings === 'function') {
                lodge.settings = { ...initialSettings };
             }

             lodge.settings = {
                 ...initialSettings,
                 ...(lodge.settings || {}),
                 layout: { ...initialSettings.layout, ...(lodge.settings?.layout || {}) },
                 background: { ...initialSettings.background, ...(lodge.settings?.background || {}) },
                 reports: { ...initialSettings.reports, ...(lodge.settings?.reports || {}) },
             };
             
             if (!lodge.currentBusinessDay) {
                lodge.currentBusinessDay = today;
             }
             if (!lodge.yesterdayBalanceConfig) {
                 lodge.yesterdayBalanceConfig = defaultYesterdayBalanceConfig;
             }
             lodge.roomSales = lodge.roomSales || [];
             lodge.kitchenSales = lodge.kitchenSales || [];
             lodge.roomExpenses = lodge.roomExpenses || [];
             lodge.kitchenExpenses = lodge.kitchenExpenses || [];
             lodge.managerExpenditures = lodge.managerExpenditures || [];
             lodge.eftReceipts = lodge.eftReceipts || [];
             lodge.eftArchives = lodge.eftArchives || [];
             if (!lodge.syncLog) {
                 lodge.syncLog = { lastBackupTimestamp: '', syncedReportIds: [] };
             }
           });
           return parsed;
         }
       }
     } catch (e) {
        console.error("Failed to parse or migrate appData from localStorage", e);
     }
     
     // Fallback to initial data, but ensure currentBusinessDay is TODAY
     const freshData = { ...initialData };
     const today = new Date().toISOString().split('T')[0];
     Object.keys(freshData.lodgeData).forEach(id => {
         freshData.lodgeData[id].currentBusinessDay = today;
     });
     return freshData;
  });
  const [selectedLodgeIdForAdmin, setSelectedLodgeIdForAdmin] = useState<string | null>(null);

  useEffect(() => {
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
          window.removeEventListener('online', handleOnline);
          window.removeEventListener('offline', handleOffline);
      };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
        const loggedInUser = localStorage.getItem('ilongo_currentUser');
        if (loggedInUser) {
          setCurrentUser(JSON.parse(loggedInUser));
          setView('dashboard');
        }
    } catch (e) {
        localStorage.removeItem('ilongo_currentUser');
    }
  }, []);
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const interactiveTarget = (e.target as HTMLElement).closest('.panel-interactive');
      if (interactiveTarget) {
        const rect = interactiveTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        (interactiveTarget as HTMLElement).style.setProperty('--mouse-x', `${x}px`);
        (interactiveTarget as HTMLElement).style.setProperty('--mouse-y', `${y}px`);
      }
      const tiltTarget = (e.target as HTMLElement).closest('.panel-3d');
      if (tiltTarget) {
          const rect = tiltTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const centerX = rect.width / 2;
          const centerY = rect.height / 2;
          const rotateX = ((y - centerY) / centerY) * -5;
          const rotateY = ((x - centerX) / centerX) * 5;
          (tiltTarget as HTMLElement).style.setProperty('--tilt-x', `${rotateX}deg`);
          (tiltTarget as HTMLElement).style.setProperty('--tilt-y', `${rotateY}deg`);
      }
    };
    const handleMouseLeave = (e: MouseEvent) => {
         const target = (e.target as HTMLElement).closest('.panel-3d');
         if (target) {
            (target as HTMLElement).style.setProperty('--tilt-x', '0deg');
            (target as HTMLElement).style.setProperty('--tilt-y', '0deg');
         }
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseout', handleMouseLeave); 
    return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseout', handleMouseLeave);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.type === AccountType.Admin && !selectedLodgeIdForAdmin && appData.lodges.length > 0) {
        setSelectedLodgeIdForAdmin(appData.lodges[0].id);
    }
  }, [currentUser, appData.lodges, selectedLodgeIdForAdmin]);

  useEffect(() => {
    localStorage.setItem('ilongo_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('ilongo_appData', JSON.stringify(appData));
  }, [appData]);

  const lodgeIdForTheme = (currentUser?.type === AccountType.Admin) ? selectedLodgeIdForAdmin : currentUser?.lodgeId;
    
  const currentSettings: Settings = useMemo(() => {
      let lodgeSettings: any | undefined;
      if (lodgeIdForTheme && appData.lodgeData[lodgeIdForTheme]) {
          lodgeSettings = appData.lodgeData[lodgeIdForTheme].settings;
      } else if ((currentUser?.type === AccountType.Admin) && appData.lodges.length > 0 && !lodgeIdForTheme) {
          const firstLodgeId = appData.lodges[0].id;
          lodgeSettings = appData.lodgeData[firstLodgeId]?.settings;
      }

      // Safety check: if lodgeSettings is a function (due to bug), treat as empty object
      const safeLodgeSettings = (typeof lodgeSettings === 'function' || !lodgeSettings) ? {} : lodgeSettings;

      return {
          ...initialSettings,
          ...safeLodgeSettings,
          layout: { ...initialSettings.layout, ...(safeLodgeSettings.layout || {}) },
          background: { ...initialSettings.background, ...(safeLodgeSettings.background || {}) },
          reports: { ...initialSettings.reports, ...(safeLodgeSettings.reports || {}) },
      };
  }, [appData, currentUser, lodgeIdForTheme]);


  useEffect(() => {
    const root = document.documentElement;
    const appBackground = document.getElementById('app-background');
    if (!appBackground) return;

    // Reset everything
    root.classList.remove('theme-dark', 'theme-light', 'theme-gold', 'theme-silver', 'theme-diamond', 'theme-cyberpunk', 'theme-starlight', 'theme-ai', 'theme-custom');
    root.style.removeProperty('--brand-gold');
    root.style.removeProperty('--brand-cyan');
    root.style.removeProperty('--brand-purple');
    appBackground.style.cssText = '';

    const { layout, background } = currentSettings;
    if (!layout || !background) return; // Extreme safety

    // Apply layout mode and theme
    root.classList.add(layout.mode === 'light' ? 'theme-light' : 'theme-dark');
    if (layout.theme) root.classList.add(layout.theme);

    // Apply custom colors if active
    if (layout.theme === 'theme-custom' && layout.customColors) {
        root.style.setProperty('--brand-gold', layout.customColors.gold);
        root.style.setProperty('--brand-cyan', layout.customColors.cyan);
        root.style.setProperty('--brand-purple', layout.customColors.purple);
    }

    // Apply background logic
    const isSpecialTheme = ['theme-cyberpunk', 'theme-starlight', 'theme-ai'].includes(layout.theme);
    
    // Only apply background customizations in Dark Mode and non-special themes
    if (layout.mode === 'dark' && !isSpecialTheme) {
        if (background.type === 'color' && background.value) {
            appBackground.style.backgroundImage = 'none';
            appBackground.style.backgroundColor = background.value;
        } else if (background.type === 'image' && background.value) {
            appBackground.style.backgroundImage = `url('${background.value}')`;
            appBackground.style.backgroundSize = 'cover';
            appBackground.style.backgroundPosition = 'center';
            appBackground.style.backgroundAttachment = 'fixed';
        } else {
            // Revert to CSS default via empty style (already cleared above)
        }
    }
}, [currentSettings]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('ilongo_currentUser', JSON.stringify(user));
    setView('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ilongo_currentUser');
    setView('login');
  };

  const handleRegister = (newUser: Omit<User, 'id' | 'verified' | 'type'>, lodgeId: string) => {
    const user: User = { 
      ...newUser, 
      id: Date.now().toString(), 
      verified: false,
      type: AccountType.Employee,
      lodgeId
    };
    setUsers([...users, user]);
    setNotification('Registration successful! Please wait for admin verification.');
    setView('login');
  };

  const handleProfileUpdate = (userId: string, displayName: string, profilePicture: string) => {
    const updatedUsers = users.map(user =>
      user.id === userId ? { ...user, displayName, profilePicture } : user
    );
    setUsers(updatedUsers);
    if (currentUser?.id === userId) {
      const updatedCurrentUser = updatedUsers.find(u => u.id === userId);
      if (updatedCurrentUser) {
        setCurrentUser(updatedCurrentUser);
        localStorage.setItem('ilongo_currentUser', JSON.stringify(updatedCurrentUser));
      }
    }
  };

  const handleSwitchLodge = (lodgeId: string) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, lodgeId };
    setCurrentUser(updatedUser);
    localStorage.setItem('ilongo_currentUser', JSON.stringify(updatedUser));
    
    // If Admin, also sync the specific admin selector
    if (currentUser.type === AccountType.Admin) {
        setSelectedLodgeIdForAdmin(lodgeId);
    }
  };

  const renderContent = () => {
    if (view === 'dashboard' && currentUser) {
      return <Dashboard 
        currentUser={currentUser} 
        onLogout={handleLogout} 
        allUsers={users} 
        setAllUsers={setUsers} 
        appData={appData} 
        setAppData={setAppData}
        selectedLodgeIdForAdmin={selectedLodgeIdForAdmin}
        setSelectedLodgeIdForAdmin={setSelectedLodgeIdForAdmin}
        onProfileUpdate={handleProfileUpdate}
        onLodgeSwitch={handleSwitchLodge}
      />;
    }
    if (view === 'register') {
      return <Register onRegister={handleRegister} onSwitchToLogin={() => setView('login')} lodges={appData.lodges} users={users} />;
    }
    return <Login 
        onLogin={handleLogin} 
        onSwitchToRegister={() => setView('register')} 
        users={users} 
    />;
  };

  const SplashScreen = () => (
    <div className="flex flex-col items-center justify-center h-full min-h-[80vh]">
      <div style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }} className="animate-fade-in-down opacity-0">
        <h1 className="text-7xl md:text-8xl font-black text-brand-gold font-serif tracking-widest uppercase text-glow-gold">
          ILONGOSTAN
        </h1>
      </div>
      <div style={{ animationDelay: '0.8s', animationFillMode: 'forwards' }} className="animate-fade-in-down opacity-0">
        <p className="mt-4 text-lg md:text-xl font-light text-brand-cyan tracking-[0.3em] animate-text-flicker">
          INITIALIZING LMI
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-gray-200 font-sans flex items-center p-4 md:p-8">
      {notification && <Notification message={notification} onClose={() => setNotification('')} />}
      <div className="w-full app-frame">
        {isLoading ? (
          <SplashScreen />
        ) : (
          renderContent()
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
};

export default App;
