
import React, { useState, useMemo } from 'react';
import { DailyReportSummary } from '../types';
import ReportDetailModal from './ReportDetailModal';

interface ReportArchivesProps {
  reports: DailyReportSummary[];
}

const ReportArchives: React.FC<ReportArchivesProps> = ({ reports }) => {
  const [selectedReport, setSelectedReport] = useState<DailyReportSummary | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const sortedReports = useMemo(() => 
    [...reports].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [reports]
  );

  const filteredReports = useMemo(() => {
    if (!searchTerm) return sortedReports;
    const lowerSearchTerm = searchTerm.toLowerCase();

    return sortedReports.filter(report => {
        // Check date (both YYYY-MM-DD and formatted)
        const formattedDate = new Date(report.date + 'T00:00:00').toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).toLowerCase();
        if (report.date.includes(lowerSearchTerm) || formattedDate.includes(lowerSearchTerm)) {
          return true;
        }

        // Check submitter name
        if (report.submittedByName.toLowerCase().includes(lowerSearchTerm)) {
          return true;
        }

        // Check keywords in report data
        const hasKeyword = (
          report.roomSales.some(s => s.itemName.toLowerCase().includes(lowerSearchTerm) || s.customerName?.toLowerCase().includes(lowerSearchTerm)) ||
          report.kitchenSales.some(s => s.itemName.toLowerCase().includes(lowerSearchTerm) || s.customerName?.toLowerCase().includes(lowerSearchTerm)) ||
          report.roomExpenses.some(e => e.name.toLowerCase().includes(lowerSearchTerm)) ||
          report.kitchenExpenses.some(e => e.name.toLowerCase().includes(lowerSearchTerm)) ||
          report.managerExpenditures.some(e => e.name.toLowerCase().includes(lowerSearchTerm))
        );

        if (hasKeyword) {
          return true;
        }

        return false;
      });
  }, [searchTerm, sortedReports]);

  return (
    <>
      {selectedReport && <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
            <h3 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">Report Archives</h3>
            <div className="w-full max-w-sm">
                <input
                    type="text"
                    placeholder="Search by date, submitter, keyword..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-2 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
                />
            </div>
        </div>

        {sortedReports.length > 0 ? (
          <div className="panel-glass p-4 rounded-lg">
            {filteredReports.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredReports.map(report => {
                  const totalSales = (report.employeeReportSnapshot?.room?.totalSales || 0) + (report.employeeReportSnapshot?.kitchen?.totalSales || 0);
                  return (
                    <button
                      key={report.id}
                      onClick={() => setSelectedReport(report)}
                      className="p-4 bg-brand-dark/40 rounded-lg text-left hover:bg-brand-light-gray/50 transition-colors transform hover:-translate-y-1"
                    >
                      <p className="font-bold text-lg text-brand-cyan">{new Date(report.date + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                      <p className="text-sm text-gray-400">Submitted by: {report.submittedByName}</p>
                      <p className="text-sm text-brand-gold mt-2">Total Sales: ${totalSales.toFixed(2)}</p>
                    </button>
                  );
                })}
              </div>
            ) : (
                <p className="text-center text-gray-500 py-10">No reports match your search criteria.</p>
            )}
          </div>
        ) : (
          <div className="text-center p-10 panel-glass rounded-lg">
            <h2 className="text-2xl font-bold text-gray-400">No Reports Found</h2>
            <p className="mt-4 text-gray-500">No final daily reports have been submitted yet.</p>
          </div>
        )}
      </div>
    </>
  );
};

export default ReportArchives;
