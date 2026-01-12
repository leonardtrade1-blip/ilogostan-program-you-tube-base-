
import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { CloudUploadIcon, CloudDownloadIcon, PhoneIcon } from './Icons';

interface InstallGuideProps {
  onClose: () => void;
}

const InstallGuide: React.FC<InstallGuideProps> = ({ onClose }) => {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-0 bg-brand-dark/95 backdrop-blur-xl z-[100] overflow-y-auto p-4 md:p-8 animate-fade-in-scale">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex justify-between items-center border-b border-white/10 pb-6">
          <div>
            <h2 className="text-4xl font-black text-brand-gold font-serif uppercase text-glow-gold tracking-widest">
              SYSTEM DEPLOYMENT HUB
            </h2>
            <p className="text-brand-cyan font-bold text-xs tracking-[0.3em] mt-2 uppercase">Protocol: Cloud Hosting & Device Installation</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-full hover:bg-white/10 text-gray-400 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="panel-glass p-6 border-l-4 border-brand-cyan relative group overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <CloudUploadIcon className="w-32 h-32" />
            </div>
            <div className="w-10 h-10 bg-brand-cyan text-brand-dark rounded-lg flex items-center justify-center font-black mb-4">1</div>
            <h3 className="text-xl font-bold text-white mb-4">Host on the Web</h3>
            <p className="text-sm text-gray-400 leading-relaxed space-y-4">
              To install on devices, you need a private web address. Use <span className="text-brand-cyan font-bold">Vercel</span> or <span className="text-brand-cyan font-bold">Netlify</span> for free hosting.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-gray-500 font-bold">
              <li className="flex items-center gap-2"><div className="w-1 h-1 bg-brand-cyan rounded-full"></div> Create GitHub account</li>
              <li className="flex items-center gap-2"><div className="w-1 h-1 bg-brand-cyan rounded-full"></div> Upload all project files</li>
              <li className="flex items-center gap-2"><div className="w-1 h-1 bg-brand-cyan rounded-full"></div> Connect Repository to Vercel</li>
            </ul>
          </div>

          {/* Step 2 */}
          <div className="panel-glass p-6 border-l-4 border-brand-gold relative group overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <CloudDownloadIcon className="w-32 h-32" />
            </div>
            <div className="w-10 h-10 bg-brand-gold text-brand-dark rounded-lg flex items-center justify-center font-black mb-4">2</div>
            <h3 className="text-xl font-bold text-white mb-4">Laptop Installation</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Open your URL in <span className="text-brand-gold font-bold">Chrome</span> or <span className="text-brand-gold font-bold">Edge</span>.
            </p>
            <p className="text-xs text-gray-500 mt-4 italic">
              Look for the "Install" icon (monitor with a plus sign) in the address bar next to the favorites star.
            </p>
            <div className="mt-4 p-3 bg-brand-gold/10 border border-brand-gold/30 rounded text-[10px] text-brand-gold font-black uppercase">
                Result: App appears in Start Menu / Applications
            </div>
          </div>

          {/* Step 3 */}
          <div className="panel-glass p-6 border-l-4 border-brand-purple relative group overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <PhoneIcon />
            </div>
            <div className="w-10 h-10 bg-brand-purple text-white rounded-lg flex items-center justify-center font-black mb-4">3</div>
            <h3 className="text-xl font-bold text-white mb-4">Mobile Device</h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-black text-brand-purple uppercase mb-1">iOS (iPhone)</p>
                <p className="text-xs text-gray-400">Tap Share <span className="inline-block px-1 bg-white/10 rounded">⎋</span> &rarr; "Add to Home Screen"</p>
              </div>
              <div>
                <p className="text-xs font-black text-brand-cyan uppercase mb-1">Android</p>
                <p className="text-xs text-gray-400">Tap Menu <span className="inline-block px-1 bg-white/10 rounded">⋮</span> &rarr; "Install App"</p>
              </div>
            </div>
          </div>
        </div>

        <div className="panel-glass p-8 border border-brand-cyan/20">
            <h4 className="text-brand-cyan font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                Why Install?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm text-gray-400">
                <p>
                    <strong className="text-white">Professional Appearance:</strong> Running the app as a standalone program removes browser tabs and address bars, providing a dedicated workstation experience for staff.
                </p>
                <p>
                    <strong className="text-white">Offline Access:</strong> Once installed, the system worker caches the interface, allowing you to open the app even when the internet is disconnected.
                </p>
            </div>
        </div>

        <footer className="text-center pb-10">
            <button 
                onClick={onClose}
                className="py-4 px-12 font-black text-xs uppercase tracking-[0.4em] rounded-full holographic-button"
            >
                Return to Command Center
            </button>
        </footer>
      </div>
    </div>
  );
};

export default InstallGuide;
