
import React, { useEffect } from 'react';

interface NotificationProps {
  message: string;
  onClose: () => void;
}

const Notification: React.FC<NotificationProps> = ({ message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto-close after 5 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div 
      className="fixed top-5 right-5 z-[100] w-full max-w-sm p-4 rounded-lg panel-glass border-2 border-brand-cyan/50 shadow-lg shadow-brand-cyan/20 animate-fade-in-out"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start justify-between">
        <p className="text-sm font-semibold text-white">{message}</p>
        <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close notification">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Notification;
