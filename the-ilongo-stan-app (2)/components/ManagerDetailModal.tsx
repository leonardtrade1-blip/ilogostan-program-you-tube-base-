import React, { useState } from 'react';

export interface Column<T> {
  header: string;
  accessor: (item: T) => React.ReactNode;
  className?: string;
}

interface ManagerDetailModalProps<T> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  data: T[];
  columns: Column<T>[];
}

const ManagerDetailModal = <T extends { id: string | number }>({ isOpen, onClose, title, data, columns }: ManagerDetailModalProps<T>) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;
  
  // A simple text-based search across all columns
  const filteredData = data.filter(item => {
    if (!searchTerm) return true;
    return columns.some(col => {
        const value = col.accessor(item);
        return typeof value === 'string' || typeof value === 'number'
            ? String(value).toLowerCase().includes(searchTerm.toLowerCase())
            : false;
    });
  });

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="w-full max-w-4xl p-8 rounded-xl modal-backdrop flex flex-col max-h-[80vh]">
        <div className="flex-shrink-0 flex justify-between items-center border-b border-brand-cyan/20 pb-4 mb-4">
          <h2 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">
            {title}
          </h2>
          <input 
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 bg-brand-gray/70 border border-brand-cyan/20 rounded-md focus:outline-none transition-all duration-300 input-glow"
          />
        </div>

        <div className="flex-grow overflow-y-auto pr-4">
          {filteredData.length > 0 ? (
            <table className="w-full text-left table-scanner-effect">
              <thead className="border-b-2 border-brand-cyan/40 sticky top-0 bg-brand-dark/80 backdrop-blur-sm">
                <tr>
                  {columns.map(col => (
                    <th key={col.header} className={`p-3 text-brand-cyan tracking-wider ${col.className?.includes('text-right') ? 'text-right' : ''}`}>
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredData.map(item => (
                  <tr key={item.id} className="border-b border-gray-700/50">
                    {columns.map(col => (
                      <td key={col.header} className={`p-3 text-gray-300 ${col.className || ''}`}>
                        {col.accessor(item)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-center text-gray-500 py-10">No data available for this view.</p>
          )}
        </div>

        <div className="mt-8 flex justify-end flex-shrink-0">
          <button onClick={onClose} className="py-2 px-6 font-bold rounded-full holographic-button">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ManagerDetailModal;