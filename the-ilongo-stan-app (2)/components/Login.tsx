
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { EyeIcon } from './Icons';
import { useLanguage } from '../contexts/LanguageContext';
import Logo from './Logo';

interface LoginProps {
  onLogin: (user: User) => void;
  onSwitchToRegister: () => void;
  users: User[];
}

const Login: React.FC<LoginProps> = ({ onLogin, onSwitchToRegister, users }) => {
  const { language, setLanguage, t } = useLanguage();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const rememberedName = localStorage.getItem('ilongo_remembered_user');
    if (rememberedName) {
      setName(rememberedName);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.name.toLowerCase() === name.toLowerCase() && u.password === password);
    if (user) {
      if (user.verified) {
        if (rememberMe) {
          localStorage.setItem('ilongo_remembered_user', user.name);
        } else {
          localStorage.removeItem('ilongo_remembered_user');
        }
        onLogin(user);
      } else {
        setError('Account not verified by administrator.');
      }
    } else {
      setError('Invalid username or password.');
    }
  };

  return (
    <div className="flex items-center justify-center py-12 relative">
      <div className="absolute top-4 right-4 flex space-x-2">
        <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded-md text-xs font-bold border ${language === 'en' ? 'bg-brand-gold text-brand-dark border-brand-gold' : 'bg-brand-dark/50 text-gray-400 border-white/20'}`}>EN</button>
        <button onClick={() => setLanguage('sw')} className={`px-3 py-1 rounded-md text-xs font-bold border ${language === 'sw' ? 'bg-brand-gold text-brand-dark border-brand-gold' : 'bg-brand-dark/50 text-gray-400 border-white/20'}`}>SW</button>
      </div>

      <div className="w-full max-w-md p-8 space-y-8 panel-glass rounded-xl shadow-2xl sparkle-effect">
        <div className="text-center break-words flex flex-col items-center">
          <Logo className="w-32 h-32 mb-6 shadow-2xl rounded-2xl border-2 border-brand-gold/30 animate-fade-in-down" />
          <h1 
            className="text-4xl md:text-5xl font-black font-serif uppercase bg-gradient-to-r from-brand-gold via-white to-brand-cyan bg-clip-text text-transparent text-scan-effect"
            style={{ letterSpacing: '0.05em', filter: 'drop-shadow(0 0 10px var(--brand-gold))' }}
          >
            {t('app_name')}
          </h1>
          <p 
            className="font-sans text-lg text-brand-cyan/80 tracking-[0.4em] uppercase mt-2"
            style={{ animation: 'text-fade-in 2s 1s ease-out forwards, pulse-glow-text 4s 2s infinite ease-in-out', opacity: 0 }}
          >
            LODGE
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('account_name')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
              required
            />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('password')}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
                required
              />
              <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-400 hover:text-brand-cyan transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon isSlashed={showPassword} />
                </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 text-brand-cyan bg-brand-gray border-white/20 rounded focus:ring-brand-cyan focus:ring-offset-brand-dark"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-400">
                {t('remember_me')}
              </label>
            </div>
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" className="w-full py-3 px-4 font-bold rounded-md holographic-button">
            {t('login_btn')}
          </button>
        </form>
        <p className="text-center text-sm text-gray-400">
          {t('dont_have_account')}{' '}
          <button onClick={onSwitchToRegister} className="font-medium text-brand-cyan hover:underline hover:text-white transition-colors">
            {t('register_here')}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;
