import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Button from '../components/Button';
import Badge from '../components/Badge';
import api from '../services/api';
import { formatDate, getRoleLabel } from '../utils/formatters';
import { CheckCircle2, KeyRound, UserCheck } from 'lucide-react';

const Profile = () => {
  const { user, updateUserState } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    institution: user?.institution || '',
    bio: user?.bio || ''
  });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    if (!profileForm.name.trim() || profileForm.name.trim().length < 2) {
      setProfileMsg({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', profileForm);
      updateUserState(res.data.data);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update profile.'
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    if (passwordForm.newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setPasswordMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update password.'
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">My Profile</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your account information, bio, and security credentials.
          </p>
        </div>

        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-2xl font-extrabold">
                {user?.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-100">{user?.name}</h2>
                <p className="text-sm text-slate-400">{user?.email}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge variant="primary">{getRoleLabel(user?.role)}</Badge>
                  <span className="text-xs text-slate-500">Joined {formatDate(user?.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4 pt-6">
            <div className="flex items-center space-x-2 text-sm font-bold text-slate-200 mb-2">
              <UserCheck size={16} className="text-indigo-400" />
              <span>Personal Information</span>
            </div>

            {profileMsg.text && (
              <div
                className={`text-xs px-4 py-3 rounded-xl border ${
                  profileMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/30 text-red-400'
                }`}
              >
                {profileMsg.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
              <Input
                label="Institution / Organization"
                value={profileForm.institution}
                onChange={(e) => setProfileForm((p) => ({ ...p, institution: e.target.value }))}
                placeholder="Your university or company"
              />
            </div>

            <Textarea
              label="Bio"
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="Tell others a bit about your learning goals or teaching focus..."
            />

            <div className="flex justify-end">
              <Button type="submit" disabled={savingProfile} className="space-x-2">
                <CheckCircle2 size={16} />
                <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Change Password" subtitle="Keep your account secure with a strong password.">
          <form onSubmit={handlePasswordChange} className="space-y-4">
            {passwordMsg.text && (
              <div
                className={`text-xs px-4 py-3 rounded-xl border ${
                  passwordMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/30 text-red-400'
                }`}
              >
                {passwordMsg.text}
              </div>
            )}

            <Input
              label="Current Password"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="New Password"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={passwordForm.confirmNewPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, confirmNewPassword: e.target.value }))}
                required
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="secondary" disabled={savingPassword} className="space-x-2">
                <KeyRound size={16} />
                <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
