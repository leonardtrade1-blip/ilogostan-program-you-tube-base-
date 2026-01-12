import React, { useMemo } from 'react';
import { Sale } from '../types';

interface FullSummaryModalProps {
  sales: Sale[];
  onClose: () => void;
}

type ActivityEvent = {
  type: 'Sold' | 'Checked Out';
  timestamp: string;
  sale: Sale;
};

const formatTime = (isoString: string) => {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const FullSummaryModal: React.FC<FullSummaryModalProps> = ({ sales, onClose }) => {
  const sortedEvents = useMemo(() => {
    const events: ActivityEvent[] = [];
    sales.forEach(sale => {
      // Add sale event
      events.push({ type: 'Sold', timestamp: sale.saleTimestamp, sale });
      // Add checkout event if it exists
      if (sale.checkoutTimestamp) {
        events.push({ type: 'Checked Out', timestamp: sale.checkoutTimestamp, sale });
      }
    });

    // Sort events chronologically
    return events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [sales]);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="w-full max-w-2xl p-8 rounded-xl panel-glass flex flex-col max-h-[80vh]">
        <div className="flex-shrink-0">
          <h2 className="text-3xl font-bold text-brand-gold font-serif mb-4 text-glow-gold border-b border-brand-cyan/20 pb-4">
            Today's Full Room Summary
          </h2>
        </div>
        
        <div className="flex-grow overflow-y-auto pr-4">
          {sortedEvents.length > 0 ? (
            <table className="w-full text-left">
              <thead className="border-b-2 border-brand-cyan/40">
                <tr>
                  <th className="p-3 text-brand-cyan tracking-wider">Time</th>
                  <th className="p-3 text-brand-cyan tracking-wider">Room</th>
                  <th className="p-3 text-brand-cyan tracking-wider">Event</th>
                  <th className="p-3 text-brand-cyan tracking-wider">Customer</th>
                  <th className="p-3 text-brand-cyan tracking-wider text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {sortedEvents.map((event, index) => (
                  <tr key={index} className="border-b border-gray-700/50 hover:bg-brand-light-gray/40 transition-colors">
                    <td className="p-3 font-mono">{formatTime(event.timestamp)}</td>
                    <td className="p-3 font-semibold">{event.sale.itemName}</td>
                    <td className={`p-3 font-bold ${event.type === 'Sold' ? 'text-green-400' : 'text-red-400'}`}>
                      {event.type}
                    </td>
                    <td className="p-3 text-gray-300">{event.sale.customerName || 'N/A'}</td>
                    <td className="p-3 text-right text-brand-gold font-semibold">
                        {event.type === 'Sold' ? `$${event.sale.price.toFixed(2)}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-center text-gray-500 py-10">No room activities recorded for today.</p>
          )}
        </div>
        
        <div className="mt-8 flex justify-end flex-shrink-0">
          <button onClick={onClose} className="py-2 px-6 bg-gradient-to-r from-brand-cyan to-brand-purple text-white font-bold rounded-full hover:shadow-lg hover:shadow-brand-cyan/30 transform hover:scale-105 transition-all duration-300">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default FullSummaryModal;