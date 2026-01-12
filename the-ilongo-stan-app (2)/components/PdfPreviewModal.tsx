
import React from 'react';
import { PrinterIcon } from './Icons';

interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string | null;
  filename: string;
}

const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({ isOpen, onClose, pdfUrl, filename }) => {
  if (!isOpen || !pdfUrl) return null;

  const handleSave = () => {
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fade-in-scale">
      <div className="w-full max-w-5xl bg-brand-dark border border-white/10 rounded-xl flex flex-col h-[90vh] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-white/10 bg-brand-gray/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-full">
                <PrinterIcon className="w-6 h-6 text-brand-cyan" />
            </div>
            <div>
                <h2 className="text-lg font-bold text-white">Print Preview</h2>
                <p className="text-xs text-gray-400">{filename}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* PDF Viewer Area */}
        <div className="flex-grow bg-gray-900 relative">
            <iframe 
                src={`${pdfUrl}#toolbar=0&view=FitH`}
                className="w-full h-full border-0"
                title="PDF Preview"
            />
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/10 bg-brand-gray/50 flex justify-end gap-4">
          <button 
            onClick={onClose} 
            className="px-6 py-3 rounded-md font-bold text-gray-300 hover:bg-white/5 border border-white/10 transition-colors"
          >
            Close
          </button>
          <button 
            onClick={handleSave} 
            className="holographic-button px-8 py-3 rounded-md font-bold flex items-center gap-2 shadow-lg"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Save to Local Storage
          </button>
        </div>
      </div>
    </div>
  );
};

export default PdfPreviewModal;
