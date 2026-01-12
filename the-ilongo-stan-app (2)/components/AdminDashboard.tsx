
import React, { useState, useEffect, useRef } from 'react';
import { User, AppData, AccountType, Settings, Room, InventoryItem, LodgeData, initialSettings } from '../types';
import SettingsComponent from './Settings';
import RealTimeOverview from './RealTimeOverview';
import { EditIcon, DeleteIcon, AlertTriangleIcon, DocumentSearchIcon, CheckIcon, CloudUploadIcon, CloudDownloadIcon, RefreshIcon } from './Icons';
import ConfirmationModal from './ConfirmationModal';
import ReportArchives from './ReportArchives';
import ManageLodgeRooms from './admin/ManageLodgeRooms';
import ManageLodgeKitchen from './admin/ManageLodgeKitchen';
import InstallGuide from './InstallGuide';
import { t, Language } from '../utils/translations';
import { exportBackup, importBackup } from '../utils/dataManagement';


interface AdminDashboardProps {
  allUsers: User[];
  setAllUsers: React.Dispatch<React.SetStateAction<User[]>>;
  appData: AppData;
  setAppData: React.Dispatch<React.SetStateAction<AppData>>;
  selectedLodgeId: string | null;
  setSelectedLodgeId: React.Dispatch<React.SetStateAction<string | null>>;
  lang: Language;
  setLang: (lang: Language) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ allUsers, setAllUsers, appData, setAppData, selectedLodgeId, setSelectedLodgeId, lang, setLang }) => {
  const selectedLodgeData = selectedLodgeId ? appData.lodgeData[selectedLodgeId] : null;
  
  const [activeTab, setActiveTab] = useState('management');
  const [newLodgeName, setNewLodgeName] = useState('');
  const [editingLodge, setEditingLodge] = useState<{id: string, name: string} | null>(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });
  
  const [restoreStatus, setRestoreStatus] = useState<{ type: 'success' | 'error' | '', message: string }>({ type: '', message: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);

  useEffect(() => {
    setActiveTab('management');
  }, [selectedLodgeId]);

  useEffect(() => {
    if (selectedLodgeId && !appData.lodges.some(l => l.id === selectedLodgeId)) {
      setSelectedLodgeId(appData.lodges[0]?.id || null);
    }
  }, [appData.lodges, selectedLodgeId, setSelectedLodgeId]);
  
  const handleVerifyUser = (userId: string) => {
    setAllUsers(prevUsers =>
      prevUsers.map(user =>
        user.id === userId ? { ...user, verified: true } : user
      )
    );
  };

  const handleAssignLodge = (userId: string, lodgeId: string) => {
    setAllUsers(prevUsers =>
      prevUsers.map(user =>
        user.id === userId ? { ...user, lodgeId: lodgeId === "unassigned" ? undefined : lodgeId } : user
      )
    );
  };
  
  const handleUserTypeChange = (userId: string, type: AccountType) => {
      setAllUsers(prevUsers => prevUsers.map(u => u.id === userId ? {...u, type} : u));
  };

  const setLodgeData = (updateFn: (prevLodgeData: LodgeData) => LodgeData) => {
    if (!selectedLodgeId) return;
    setAppData(prevAppData => ({
      ...prevAppData,
      lodgeData: {
        ...prevAppData.lodgeData,
        [selectedLodgeId]: updateFn(prevAppData.lodgeData[selectedLodgeId]),
      },
    }));
  };
  
  const handleLodgeSettingsUpdate = (update: Settings | ((prev: Settings) => Settings)) => {
    if (!selectedLodgeId) return;
    setLodgeData(prev => {
        const currentSettings = prev.settings;
        const nextSettings = typeof update === 'function' ? update(currentSettings) : update;
        return { ...prev, settings: nextSettings };
    });
  };

  const handleAddLodge = () => {
    if (!newLodgeName.trim()) return;
    const newLodgeId = `lodge-${Date.now()}`;
    const newLodge = { id: newLodgeId, name: newLodgeName.trim() };
    const baseSettings = appData.lodges[0] ? appData.lodgeData[appData.lodges[0].id]?.settings : null;
    const newLodgeData: LodgeData = { 
        rooms: [], inventory: [], roomSales: [], kitchenSales: [], roomExpenses: [], kitchenExpenses: [], bookings: [], tasks: [],
        settings: baseSettings || initialSettings, managerNotes: '', managerExpenditures: [], historicalReports: [],
        currentBusinessDay: new Date().toISOString().split('T')[0], eftReceipts: [], eftArchives: [],
    };
    setAppData(prev => ({
      ...prev,
      lodges: [...prev.lodges, newLodge],
      lodgeData: { ...prev.lodgeData, [newLodgeId]: newLodgeData }
    }));
    setNewLodgeName('');
  };

  const handleUpdateLodgeName = () => {
    if (!editingLodge || !editingLodge.name.trim()) return;
    setAppData(prev => ({
        ...prev,
        lodges: prev.lodges.map(l => l.id === editingLodge.id ? { ...l, name: editingLodge.name.trim() } : l)
    }));
    setEditingLodge(null);
  };
  
  const handleDeleteLodge = (lodgeId: string) => {
      setConfirmModal({
        isOpen: true,
        title: t('delete_lodge', lang),
        message: t('delete_lodge_confirm', lang),
        onConfirm: () => {
          setAppData(prev => {
              const newLodges = prev.lodges.filter(l => l.id !== lodgeId);
              const newLodgeData = { ...prev.lodgeData };
              delete newLodgeData[lodgeId];
              return { ...prev, lodges: newLodges, lodgeData: newLodgeData };
          });
          setAllUsers(prevUsers => prevUsers.map(u => u.lodgeId === lodgeId ? { ...u, lodgeId: undefined } : u));
        }
      });
  };

  const handleClearArchives = () => {
      setConfirmModal({
          isOpen: true,
          title: t('clear_archives', lang),
          message: t('clear_archives_confirm', lang),
          onConfirm: () => {
              setLodgeData(prev => ({ ...prev, historicalReports: [] }));
          }
      });
  };
  
  const handleManualBackup = () => {
      exportBackup(appData, allUsers);
  };

  const handleOneClickRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setRestoreStatus({ type: '', message: t('please_wait', lang) });
      try {
          const result = await importBackup(file, appData, allUsers);
          setAppData(result.appData);
          setAllUsers(result.users);
          setRestoreStatus({ type: 'success', message: result.report });
      } catch (e: any) {
          setRestoreStatus({ type: 'error', message: e.message || 'Import failed.' });
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getTabClass = (tabName: string) => {
    return `relative py-3 px-6 font-bold tracking-wider text-lg transition-all duration-300 outline-none transform hover:-translate-y-1 ${
      activeTab === tabName 
        ? 'text-brand-cyan text-glow-cyan' 
        : 'text-gray-500 hover:text-gray-200'
    }`;
  };

  return (
    <div className="space-y-8">
      {isInstallGuideOpen && <InstallGuide onClose={() => setIsInstallGuideOpen(false)} />}
      <ConfirmationModal 
        isOpen={confirmModal.isOpen} 
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })} 
        onConfirm={confirmModal.onConfirm} 
        title={confirmModal.title}
      >
        <p>{confirmModal.message}</p>
      </ConfirmationModal>

      <div className="flex justify-between items-center border-b-2 border-brand-gold/30 pb-2">
         <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">{t('admin_control_panel', lang)}</h2>
         <div className="flex gap-4 items-end">
            <button 
                onClick={() => setIsInstallGuideOpen(true)}
                className="px-4 py-2 bg-brand-cyan/20 border border-brand-cyan text-brand-cyan rounded-md text-xs font-black uppercase hover:bg-brand-cyan hover:text-brand-dark transition-all"
            >
                Deployment Guide
            </button>
            <div>
                <label htmlFor="lodge-select" className="text-sm font-bold text-gray-400 block mb-1">{t('managing_lodge', lang)}:</label>
                <select id="lodge-select" value={selectedLodgeId || ''} onChange={(e) => setSelectedLodgeId(e.target.value)} className="w-64 px-3 py-2 rounded-md input-glow">
                    {appData.lodges.map(lodge => <option key={lodge.id} value={lodge.id}>{lodge.name}</option>)}
                </select>
            </div>
         </div>
      </div>
      
      <div>
        <h3 className="text-2xl font-semibold font-sans text-brand-cyan text-glow-cyan mb-4">{t('system_command', lang)}</h3>
        <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1 p-6 rounded-lg panel-inset-glass space-y-4">
                <h4 className="font-bold text-lg text-brand-gold">{t('manage_lodges', lang)}</h4>
                <div className="flex gap-2">
                    <input type="text" value={newLodgeName} onChange={e => setNewLodgeName(e.target.value)} placeholder={t('placeholder_new_lodge_name', lang)} className="flex-grow px-3 py-2 rounded-md input-glow"/>
                    <button onClick={handleAddLodge} className="px-4 font-bold rounded-md holographic-button">{t('add', lang)}</button>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-2">
                    {appData.lodges.map(lodge => (
                        <div key={lodge.id} className="flex items-center justify-between bg-brand-dark/30 p-2 rounded-md">
                           {editingLodge?.id === lodge.id ? ( <input type="text" value={editingLodge.name} onChange={e => setEditingLodge({...editingLodge, name: e.target.value})} className="flex-grow px-2 py-1 rounded-md input-glow" /> ) : ( <span className="font-semibold">{lodge.name}</span> )}
                            <div className="flex items-center space-x-2">
                                {editingLodge?.id === lodge.id ? ( <> <button onClick={handleUpdateLodgeName} className="text-green-400 hover:text-green-300">{t('save', lang)}</button> <button onClick={() => setEditingLodge(null)} className="text-gray-400 hover:text-white">{t('cancel', lang)}</button> </> ) : ( <> <button onClick={() => setEditingLodge({id: lodge.id, name: lodge.name})} className="text-gray-400 hover:text-brand-cyan"><EditIcon/></button> {appData.lodges.length > 1 && <button onClick={() => handleDeleteLodge(lodge.id)} className="text-gray-400 hover:text-red-400"><DeleteIcon/></button>} </> )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="flex-1 p-6 rounded-lg panel-inset-glass">
                 <h4 className="font-bold text-lg text-brand-gold mb-4">{t('user_management', lang)}</h4>
                <div className="overflow-x-auto max-h-56">
                <table className="w-full text-left table-scanner-effect">
                    <thead className="border-b-2 border-brand-cyan/40">
                    <tr>
                        <th className="p-2">{t('name', lang)}</th><th className="p-2">{t('status', lang)}</th><th className="p-2">{t('role', lang)}</th><th className="p-2">{t('assigned_lodge', lang)}</th>
                    </tr>
                    </thead>
                    <tbody>
                    {allUsers.filter(u => u.type !== AccountType.Admin).map(user => (
                        <tr key={user.id} className="border-b border-gray-700/50">
                        <td className="p-2">{user.name}</td>
                        <td className="p-2 font-bold">{!user.verified ? <button onClick={() => handleVerifyUser(user.id)} className="text-yellow-400 hover:text-yellow-200 text-sm">{t('verify', lang)}</button> : <span className="text-green-400">{t('verified', lang)}</span>}</td>
                        <td className="p-2">
                            <select value={user.type} onChange={e => handleUserTypeChange(user.id, e.target.value as AccountType)} className="w-full px-2 py-1 rounded-md input-glow" disabled={!user.verified}>
                                <option value={AccountType.Employee}>Employee</option>
                                <option value={AccountType.Manager}>Manager</option>
                            </select>
                        </td>
                        <td className="p-2"><select value={user.lodgeId || "unassigned"} onChange={e => handleAssignLodge(user.id, e.target.value)} className="w-full px-2 py-1 rounded-md input-glow" disabled={!user.verified}> <option value="unassigned">{t('unassigned', lang)}</option> {appData.lodges.map(lodge => <option key={lodge.id} value={lodge.id}>{lodge.name}</option>)} </select></td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
            </div>
        </div>
      </div>
        
      {selectedLodgeData ? (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">{t('lodge', lang)}: <span className="text-white">{appData.lodges.find(l => l.id === selectedLodgeId)?.name}</span></h3>
            </div>

            <div className="flex border-b-2 border-white/10 flex-wrap">
                <button onClick={() => setActiveTab('overview')} className={getTabClass('overview')}>{t('tab_overview', lang)}</button>
                <button onClick={() => setActiveTab('management')} className={getTabClass('management')}>{t('tab_management', lang)}</button>
                <button onClick={() => setActiveTab('recovery')} className={getTabClass('recovery')}>Data Maintenance</button>
                <button onClick={() => setActiveTab('archives')} className={getTabClass('archives')}>{t('tab_archives', lang)}</button>
            </div>

            {activeTab === 'overview' && <RealTimeOverview lodgeData={selectedLodgeData} />}

            {activeTab === 'archives' && (
                <div>
                    <div className="flex justify-end mb-4">
                        <button onClick={handleClearArchives} className="holographic-button-red py-2 px-4 rounded-md font-bold text-sm">
                            {t('clear_archives', lang)}
                        </button>
                    </div>
                    <ReportArchives reports={selectedLodgeData.historicalReports} />
                </div>
            )}

            {activeTab === 'management' && (
                <div className="space-y-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <ManageLodgeRooms lodgeData={selectedLodgeData} setLodgeData={setLodgeData} setConfirmModal={setConfirmModal} />
                        <ManageLodgeKitchen lodgeData={selectedLodgeData} setLodgeData={setLodgeData} setConfirmModal={setConfirmModal} />
                    </div>
                    <SettingsComponent settings={selectedLodgeData.settings} setSettings={handleLodgeSettingsUpdate} />
                </div>
            )}

            {activeTab === 'recovery' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fade-in-down">
                    <div className="p-6 rounded-lg panel-glass border border-brand-cyan/30">
                        <h4 className="text-2xl font-semibold mb-4 text-brand-cyan text-glow-cyan flex items-center gap-2">
                            <CloudDownloadIcon className="w-6 h-6" />
                            Data Export
                        </h4>
                        <p className="text-gray-400 text-sm mb-6">Download a physical copy of all system data to your local device for safekeeping.</p>
                        <button onClick={handleManualBackup} className="w-full py-4 font-bold rounded-md bg-brand-cyan/20 text-brand-cyan border border-brand-cyan hover:bg-brand-cyan/40 transition-all flex items-center justify-center gap-2">
                            <CloudDownloadIcon className="h-5 w-5" />
                            Export Data Backup (.json)
                        </button>
                    </div>

                    <div className="p-6 rounded-lg panel-glass border border-brand-purple/30">
                        <h4 className="text-2xl font-semibold mb-4 text-brand-purple text-glow-cyan flex items-center gap-2">
                            <RefreshIcon className="w-6 h-6" />
                            Data Import
                        </h4>
                        <p className="text-gray-400 text-sm mb-6">Import a previously exported backup file to merge or restore historical data.</p>
                        <input type="file" accept=".json" onChange={handleOneClickRestore} ref={fileInputRef} className="hidden" />
                        <div 
                            className="p-8 bg-brand-dark/20 rounded-xl border-2 border-dashed border-brand-purple/40 hover:border-brand-purple hover:bg-brand-purple/10 transition-all cursor-pointer text-center" 
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <RefreshIcon className="h-12 w-12 text-brand-purple mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-white mb-2">Select Backup File</h3>
                            <p className="text-gray-400 text-sm">Upload a .json file to begin merge</p>
                        </div>
                        {restoreStatus.message && (
                            <div className={`mt-4 p-4 rounded-md text-center font-bold border ${restoreStatus.type === 'success' ? 'bg-green-900/30 text-green-400 border-green-500/50' : 'bg-red-900/30 text-red-400 border-red-500/50'}`}>
                                {restoreStatus.message}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
      ) : (
        <div className="text-center p-10 panel-glass rounded-lg">
            <h2 className="text-2xl font-bold text-yellow-400">{t('no_lodge_selected', lang)}</h2>
            <p className="mt-4 text-gray-300">Please select a lodge to manage.</p>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
