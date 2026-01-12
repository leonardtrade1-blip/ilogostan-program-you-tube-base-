import React, { useState, useRef } from 'react';
import { User } from '../types';
import { UserCircleIcon } from './Icons';

interface ProfileEditModalProps {
  currentUser: User;
  onClose: () => void;
  onUpdate: (userId: string, displayName: string, profilePicture: string) => void;
}

const ProfileEditModal: React.FC<ProfileEditModalProps> = ({ currentUser, onClose, onUpdate }) => {
  const [displayName, setDisplayName] = useState(currentUser.displayName || currentUser.name);
  const [profilePicture, setProfilePicture] = useState(currentUser.profilePicture || '');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
          setError('Image is too large. Please select an image under 2MB.');
          return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result as string);
        setError('');
      };
      reader.onerror = () => {
        setError('Failed to read image file.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdate = () => {
    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }
    onUpdate(currentUser.id, displayName.trim(), profilePicture);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-brand-dark/50 flex items-center justify-center z-[100]" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div className="w-full max-w-lg p-8 rounded-xl modal-backdrop sparkle-effect animate-fade-in-scale">
        <h2 id="profile-modal-title" className="text-3xl font-bold text-brand-gold font-serif mb-6 text-glow-gold">Edit Profile</h2>
        <div className="space-y-6">
          <div className="flex flex-col items-center space-y-4">
            {profilePicture ? (
              <img src={profilePicture} alt="Profile Preview" className="h-32 w-32 rounded-full object-cover border-4 border-brand-cyan/30" />
            ) : (
              <div className="h-32 w-32 rounded-full bg-brand-purple/20 flex items-center justify-center border-4 border-brand-cyan/30">
                <UserCircleIcon className="h-24 w-24 text-brand-cyan/50" />
              </div>
            )}
            <input type="file" accept="image/png, image/jpeg, image/webp" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
            <button onClick={() => fileInputRef.current?.click()} className="holographic-button py-2 px-5 text-sm font-bold rounded-md">
              Upload Picture
            </button>
          </div>
          <div>
            <label htmlFor="displayName" className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Display Name</label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full input-glow"
              placeholder="Your public name"
            />
            <p className="text-xs text-gray-500 mt-1">This name will be used on reports and records.</p>
          </div>
          {error && <p className="text-sm text-red-400 text-center">{error}</p>}
        </div>
        <div className="mt-8 flex justify-end space-x-4">
          <button type="button" onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            Cancel
          </button>
          <button type="button" onClick={handleUpdate} className="py-2 px-6 font-bold rounded-full holographic-button">
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileEditModal;