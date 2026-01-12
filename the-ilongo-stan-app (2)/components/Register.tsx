
import React, { useState } from 'react';
import { User, Lodge } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface RegisterProps {
  onRegister: (newUser: Omit<User, 'id' | 'type' | 'verified'>, lodgeId: string) => void;
  onSwitchToLogin: () => void;
  lodges: Lodge[];
  users: User[];
}

const Register: React.FC<RegisterProps> = ({ onRegister, onSwitchToLogin, lodges, users }) => {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [lodgeId, setLodgeId] = useState<string>(lodges[0]?.id || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lodgeId) {
        setError(t('please_select_lodge'));
        return;
    }
    if (password !== confirmPassword) {
      setError(t('passwords_do_not_match'));
      return;
    }
    const existingUser = users.find(u => u.name.toLowerCase() === name.toLowerCase());
    if (existingUser) {
        setError(t('account_exists'));
        return;
    }
    setError('');
    onRegister({ name, password }, lodgeId);
  };

  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-full max-w-md p-8 space-y-6 panel-glass rounded-xl shadow-2xl">
        <h1 className="text-4xl font-bold text-center text-brand-cyan font-serif text-glow-cyan">{t('register_title')}</h1>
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
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
              required
            />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('confirm_password')}</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
              required
            />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">{t('select_lodge')}</label>
            <select
                value={lodgeId}
                onChange={e => setLodgeId(e.target.value)}
                className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow"
                required
            >
                {lodges.map(lodge => (
                    <option key={lodge.id} value={lodge.id}>{lodge.name}</option>
                ))}
            </select>
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" className="w-full py-3 px-4 font-bold rounded-md holographic-button">
            {t('register_btn')}
          </button>
        </form>
        <p className="text-center text-sm text-gray-400">
          {t('already_have_account')}{' '}
          <button onClick={onSwitchToLogin} className="font-medium text-brand-cyan hover:underline hover:text-white transition-colors">
            {t('login_here')}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Register;
