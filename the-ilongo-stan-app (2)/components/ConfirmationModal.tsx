
import React from 'react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: React.ReactNode;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, children }) => {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-brand-dark/50 flex items-center justify-center z-50" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop sparkle-effect animate-fade-in-scale">
        <h2 id="modal-title" className="text-3xl font-bold text-amber-400 font-serif mb-4 text-glow-gold">{title}</h2>
        <div className="text-gray-300 mb-8 border-b border-amber-500/20 pb-4">
          {children}
        </div>
        <div className="flex justify-end space-x-4">
          <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            Cancel
          </button>
          <button onClick={handleConfirm} className="py-2 px-6 font-bold rounded-full holographic-button-red">
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
