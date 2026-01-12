
import React, { useState, useMemo } from 'react';
import { DailyReportSummary } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';

interface AnalysisChartsProps {
  historicalReports: DailyReportSummary[];
}

const Chart: React.FC<{ data: { label: string; value: number }[]; title: string; colorClass: string }> = ({ data, title, colorClass }) => {
    const maxValue = Math.max(...data.map(d => d.value), 0);
    return (
        <div className="p-4 rounded-lg panel-inset-glass">
            <h4 className="text-lg font-semibold text-brand-cyan mb-4">{title}</h4>
            <div className="flex justify-around items-end h-64 space-x-2">
                {data.map((item, index) => (
                    <div key={index} className="flex-1 flex flex-col items-center justify-end" title={`${item.label}: $${item.value.toFixed(2)}`}>
                        <div 
                            className={`${colorClass} w-full rounded-t-md transition-all duration-500`}
                            style={{ height: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%` }}
                        ></div>
                        <p className="text-xs text-gray-400 mt-1 truncate">{item.label}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};


const AnalysisCharts: React.FC<AnalysisChartsProps> = ({ historicalReports }) => {
  const { t } = useLanguage();
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const [startDate, setStartDate] = useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(today);

  const filteredReports = useMemo(() => {
    return historicalReports.filter(report => {
      const reportDate = new Date(report.date);
      return reportDate >= new Date(startDate) && reportDate <= new Date(endDate);
    }).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [historicalReports, startDate, endDate]);
  
  const chartData = useMemo(() => {
      const revenue = filteredReports.map(r => ({
          label: new Date(r.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric'}),
          value: (r.managerReportSnapshot.room.totalSale || 0) + (r.managerReportSnapshot.kitchen.totalSale || 0)
      }));
       const expenses = filteredReports.map(r => ({
          label: new Date(r.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric'}),
          value: (r.managerReportSnapshot.room.netExpense || 0) + (r.managerReportSnapshot.kitchen.netExpense || 0)
      }));
       const profit = filteredReports.map(r => ({
          label: new Date(r.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric'}),
          value: (r.managerReportSnapshot.room.finalProfitCash || 0) + (r.managerReportSnapshot.room.finalProfitMobile || 0) + (r.managerReportSnapshot.kitchen.finalProfitCash || 0) + (r.managerReportSnapshot.kitchen.finalProfitMobile || 0)
      }));
      return { revenue, expenses, profit };
  }, [filteredReports]);
  
  const exportData = () => {
    const headers = "Date,Total Revenue,Total Expenses,Net Profit,Submitted By\n";
    const csvContent = filteredReports.map(r => {
        const revenue = (r.managerReportSnapshot.room.totalSale || 0) + (r.managerReportSnapshot.kitchen.totalSale || 0);
        const expenses = (r.managerReportSnapshot.room.netExpense || 0) + (r.managerReportSnapshot.kitchen.netExpense || 0);
        const profit = revenue - expenses;
        return [r.date, revenue.toFixed(2), expenses.toFixed(2), profit.toFixed(2), r.submittedByName].join(',');
    }).join('\n');
    
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `ilongostan_report_${startDate}_to_${endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
        <div className="p-4 rounded-lg panel-glass flex flex-col md:flex-row justify-between items-center gap-4">
            <h3 className="text-2xl font-semibold text-brand-gold font-serif text-glow-gold">{t('financial_analysis')}</h3>
            <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                    <label htmlFor="start-date" className="text-sm font-bold text-gray-400">{t('from')}:</label>
                    <input id="start-date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input-glow px-2 py-1 rounded-md" />
                </div>
                 <div className="flex items-center gap-2">
                    <label htmlFor="end-date" className="text-sm font-bold text-gray-400">{t('to')}:</label>
                    <input id="end-date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="input-glow px-2 py-1 rounded-md" />
                </div>
                <button onClick={exportData} className="liquid-crystal-button py-2 px-4 rounded-md font-bold text-sm">{t('export_csv')}</button>
            </div>
        </div>

        {filteredReports.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Chart data={chartData.revenue} title={t('total_revenue_over_time')} colorClass="bg-brand-gold" />
                <Chart data={chartData.expenses} title={t('total_expenses_over_time')} colorClass="bg-red-500" />
                <Chart data={chartData.profit} title={t('net_profit_over_time')} colorClass="bg-green-500" />
            </div>
        ) : (
             <div className="text-center p-10 panel-glass rounded-lg">
                <h2 className="text-2xl font-bold text-gray-400">{t('no_data_range')}</h2>
                <p className="mt-4 text-gray-500">{t('no_data_desc')}</p>
            </div>
        )}
    </div>
  );
};

export default AnalysisCharts;
