
import { AppData, User, LodgeData, DailyReportSummary, EftDailyReport } from '../types';

export const exportBackup = (appData: AppData, users: User[]): AppData => {
    const backupData = {
        version: "2.0",
        timestamp: new Date().toISOString(),
        appData,
        users
    };
    const dataStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const date = new Date().toISOString().split('T')[0];
    link.download = `IlongoStan_LocalBackup_${date}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return appData;
};

export const importBackup = (file: File, currentAppData: AppData, currentUsers: User[]): Promise<{ appData: AppData, users: User[], report: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                if (event.target?.result && typeof event.target.result === 'string') {
                    const backup = JSON.parse(event.target.result);
                    if (!backup.appData || !backup.users) {
                        reject(new Error("Invalid backup file format."));
                        return;
                    }
                    const backupAppData = backup.appData as AppData;
                    const backupUsers = backup.users as User[];
                    let mergedReportsCount = 0;
                    let mergedUsersCount = 0;
                    const mergedUsers = [...currentUsers];
                    backupUsers.forEach(bUser => {
                        if (!mergedUsers.some(u => u.id === bUser.id)) {
                            mergedUsers.push(bUser);
                            mergedUsersCount++;
                        }
                    });
                    const mergedLodgeData = { ...currentAppData.lodgeData };
                    Object.keys(backupAppData.lodgeData).forEach(lodgeId => {
                        const backupLodge = backupAppData.lodgeData[lodgeId];
                        const localLodge = mergedLodgeData[lodgeId];
                        if (!localLodge) {
                            mergedLodgeData[lodgeId] = backupLodge;
                        } else {
                            const localReportIds = new Set(localLodge.historicalReports.map(r => r.id));
                            const missingReports = backupLodge.historicalReports.filter(r => !localReportIds.has(r.id));
                            if (missingReports.length > 0) {
                                localLodge.historicalReports = [...localLodge.historicalReports, ...missingReports];
                                localLodge.historicalReports.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                                mergedReportsCount += missingReports.length;
                            }
                            const localEftIds = new Set(localLodge.eftArchives.map(r => r.id));
                            const missingEft = backupLodge.eftArchives.filter(r => !localEftIds.has(r.id));
                            if (missingEft.length > 0) {
                                localLodge.eftArchives = [...localLodge.eftArchives, ...missingEft];
                            }
                        }
                    });
                    const mergedLodges = [...currentAppData.lodges];
                    backupAppData.lodges.forEach(bLodge => {
                        if (!mergedLodges.some(l => l.id === bLodge.id)) {
                            mergedLodges.push(bLodge);
                        }
                    });
                    resolve({ 
                        appData: { lodges: mergedLodges, lodgeData: mergedLodgeData }, 
                        users: mergedUsers,
                        report: `Successfully merged ${mergedReportsCount} historical reports and ${mergedUsersCount} users.`
                    });
                }
            } catch (e) {
                reject(new Error("Failed to parse backup file."));
            }
        };
        reader.onerror = () => reject(new Error("Error reading file."));
        reader.readAsText(file);
    });
};
