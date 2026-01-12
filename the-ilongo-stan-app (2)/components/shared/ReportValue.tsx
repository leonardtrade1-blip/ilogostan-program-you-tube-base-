import React from 'react';

const ReportValue: React.FC<{ label: string; value: string | number; isTotal?: boolean; className?: string, valueColor?: string, glowType?: 'positive' | 'negative' }> = ({ label, value, isTotal = false, className = '', valueColor, glowType }) => {
  
  const glowClass = glowType === 'positive' ? 'data-glow-positive' : glowType === 'negative' ? 'data-glow-negative' : '';

  return (
    <div className={`flex justify-between items-center ${isTotal ? 'text-lg font-bold border-t-2 border-brand-gold/20 pt-3 mt-3' : 'text-sm'}`}>
      <p className="text-gray-400">{label}</p>
      <p className={`font-semibold ${isTotal ? 'text-2xl font-sans' : ''} ${valueColor || 'text-gray-200'} ${className} ${glowClass}`}>{typeof value === 'number' ? `$${value.toFixed(2)}` : value}</p>
    </div>
  );
};

export default ReportValue;