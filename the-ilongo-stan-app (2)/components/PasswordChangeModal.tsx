import React, { useState } from 'react';
import { User } from '../types';
import { EyeIcon } from './Icons';

interface PasswordChangeModalProps {
  currentUser: User;
  onClose: () => void;
  onPasswordChange: (userId: string, newPass: string) => boolean; // returns success status
}

const PasswordChangeModal: React.FC<PasswordChangeModalProps> = ({ currentUser, onClose, onPasswordChange }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (currentUser.password !== currentPassword) {
      setError('Current password is incorrect.');
      return;
    }
    if (newPassword.length < 3) {
      setError('New password must be at least 3 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password cannot be the same as the old one.');
      return;
    }

    const wasSuccessful = onPasswordChange(currentUser.id, newPassword);
    if (wasSuccessful) {
      setSuccess('Password changed successfully!');
      setTimeout(() => {
        onClose();
      }, 2000);
    } else {
      setError('An unexpected error occurred.');
    }
  };

  return (
    <div className="fixed inset-0 bg-brand-dark/50 flex items-center justify-center z-[100]" role="dialog" aria-modal="true" aria-labelledby="password-modal-title">
      <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop sparkle-effect animate-fade-in-scale">
        <h2 id="password-modal-title" className="text-3xl font-bold text-brand-gold font-serif mb-6 text-glow-gold">Change Password</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Current Password</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full input-glow pr-12"
                required
              />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-400 hover:text-brand-cyan transition-colors" aria-label="Toggle current password visibility"><EyeIcon isSlashed={showCurrent} /></button>
            </div>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full input-glow pr-12"
                required
              />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-400 hover:text-brand-cyan transition-colors" aria-label="Toggle new password visibility"><EyeIcon isSlashed={showNew} /></button>
            </div>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Confirm New Password</label>
            <input
              type={showNew ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full input-glow"
              required
            />
          </div>
          {error && <p className="text-sm text-red-400 text-center">{error}</p>}
          {success && <p className="text-sm text-green-400 text-center">{success}</p>}
          <div className="mt-8 flex justify-end space-x-4">
            <button type="button" onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
              Cancel
            </button>
            <button type="submit" className="py-2 px-6 font-bold rounded-full holographic-button">
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PasswordChangeModal;