import React, { useEffect, useState } from 'react';
import { UserSession, useAuth } from '@/lib/auth';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { X, UserCircle, Mail, MapPin, ShieldCheck, KeyRound, Save, LogOut, Pencil } from 'lucide-react';
import { controlClass } from '@/components/ui/field-styles';

interface UserProfileModalProps {
  user: UserSession | null;
  onClose: () => void;
  onLogout: () => void;
}

export function UserProfileModal({ user, onClose, onLogout }: UserProfileModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [region, setRegion] = useState(user?.region ?? '');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileBusy(true);
    setProfileMessage(null);
    try {
      const res = await fetch('/api/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, region }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({})) as { error?: string; user?: UserSession };
      if (!res.ok || !data.user) {
        setProfileMessage({ kind: 'error', text: data.error ?? 'Your profile was not saved.' });
        return;
      }
      updateUser(data.user);
      setEditing(false);
      setProfileMessage({ kind: 'ok', text: 'Profile updated.' });
    } catch {
      setProfileMessage({ kind: 'error', text: 'Network error. Please try again.' });
    } finally {
      setProfileBusy(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessageType('error');
      setMessage('New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setMessageType('error');
      setMessage('New password must be at least 8 characters.');
      return;
    }
    setIsSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) {
        setMessageType('error');
        setMessage(data.error ?? 'Password reset failed.');
        return;
      }
      setMessageType('success');
      setMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setMessageType('error');
      setMessage('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="my-profile-title" className="flex max-h-[100dvh] w-full max-w-md flex-col border border-[#E7E5E4] bg-white sm:max-h-[90vh]">
        <div className="flex shrink-0 items-center justify-between bg-[#1C1917] px-4 py-3 sm:px-6">
          <h2 id="my-profile-title" className="text-base font-semibold text-white">My Profile</h2>
          <button type="button" onClick={onClose} aria-label="Close My Profile" className="inline-flex h-8 items-center gap-1.5 border border-white/20 px-2.5 text-xs font-medium text-white hover:bg-white/10">
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Close
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-[#E5E0DB]">
            <div className="w-16 h-16 flex items-center justify-center bg-[#F5F5F4] rounded-full border-2 border-[#E5E0DB]">
              <UserCircle className="w-10 h-10 text-[#A8A29E]" />
            </div>
            <div>
              <p className="text-xl font-bold text-[#1C1917]">{user.name}</p>
              <p className="text-sm font-medium text-[#78716C] capitalize">{user.role.replace('_', ' ')}</p>
            </div>
          </div>

          {editing ? (
            <form onSubmit={saveProfile} className="mb-8 space-y-4 rounded-md border border-[#E5E0DB] bg-[#F7F4EF] p-4">
              <h3 className="text-sm font-bold text-[#1C1917]">Edit Your Profile</h3>
              <label className="block text-sm font-medium text-[#1C1917]">
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" className={controlClass('input', { className: 'mt-1' })} />
              </label>
              <label className="block text-sm font-medium text-[#1C1917]">
                Region / Province
                <select value={region} onChange={(e) => setRegion(e.target.value)} required className={controlClass('select', { className: 'mt-1' })}>
                  <option value="">Choose your province</option>
                  {ZIMBABWE_PROVINCES.map((province) => <option key={province.id} value={province.name}>{province.name}</option>)}
                </select>
              </label>
              <p className="text-xs text-[#78716C]">To change your email address or role, contact HEVACRAZ.</p>
              {profileMessage?.kind === 'error' && <p role="alert" className="text-xs font-semibold text-red-600">{profileMessage.text}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setEditing(false); setName(user?.name ?? ''); setRegion(user?.region ?? ''); setProfileMessage(null); }} className="min-h-11 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917]">Cancel</button>
                <button type="submit" disabled={profileBusy} className="min-h-11 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-60">{profileBusy ? 'Saving…' : 'Save Profile'}</button>
              </div>
            </form>
          ) : (
          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center bg-[#F5F5F4] rounded text-[#7A6A54]">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#78716C]">Email Address</p>
                <p className="text-sm font-medium text-[#1C1917]">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center bg-amber-50 rounded text-amber-600">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#78716C]">Region / Province</p>
                <p className="text-sm font-medium text-[#1C1917]">{user.region || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center bg-[#F1ECE4] rounded text-[#7A6A54]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#78716C]">Account Status</p>
                <p className="text-sm font-medium text-[#5C4F3C]">Active & Verified</p>
              </div>
            </div>
            {profileMessage?.kind === 'ok' && <p role="status" className="text-xs font-semibold text-[#7A6A54]">{profileMessage.text}</p>}
            <button type="button" onClick={() => { setEditing(true); setProfileMessage(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#F7F4EF]">
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit Profile
            </button>
          </div>
          )}

          <form onSubmit={handlePasswordReset} className="space-y-4 p-4 bg-[#F7F4EF] border border-[#E5E0DB] rounded-md">
            <h3 className="text-sm font-bold text-[#1C1917] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#78716C]" />
              Reset Password
            </h3>
            {message && (
              <p className={`text-xs font-semibold ${messageType === 'success' ? 'text-[#7A6A54]' : 'text-red-600'}`}>
                {message}
              </p>
            )}
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={controlClass('input')}
              required
            />
            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={controlClass('input')}
              required
            />
            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={controlClass('input')}
              required
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 bg-[#1C1917] text-white px-4 py-2 text-sm font-semibold hover:bg-[#44403C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? 'Updating…' : 'Update Password'}
            </button>
          </form>

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#E5E0DB] pt-6">
            <button
              type="button"
              onClick={onClose}
              className="h-8 border border-[#E5E0DB] bg-white px-4 text-xs font-medium text-[#1C1917] hover:bg-[#F7F4EF]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-6 py-2 bg-red-50 text-red-600 hover:bg-red-100 font-semibold text-sm transition-colors border border-red-200"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
