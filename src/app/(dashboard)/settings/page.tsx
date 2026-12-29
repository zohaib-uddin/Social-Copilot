import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, User, Sliders, Bell } from 'lucide-react';
import SettingsTabs from '../../../components/settings/settings-tabs';
import ProfileForm from '../../../components/settings/profile-form';
import PreferencesForm from '../../../components/settings/preferences-form';
import NotificationToggles from '../../../components/settings/notification-toggles';

export default function WorkspaceSettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'notifications'>('profile');

  // Real session persistent simulation state
  const [profileData, setProfileData] = useState({
    name: 'Alex Mercer',
    email: 'alex_mercer22@socialpilot.co',
    role: 'Administrator',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=250&auto=format&fit=crop',
  });

  const [preferencesData, setPreferencesData] = useState({
    timezone: 'UTC',
    defaultPlatform: 'linkedin',
    aiTone: 'enthusiastic' as const,
  });

  const [notificationData, setNotificationData] = useState({
    onPublish: true,
    onFail: true,
    onWeeklyDigest: false,
  });

  const renderActiveCard = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <motion.div
            key="profile-form-wrap"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            <ProfileForm />
          </motion.div>
        );
      case 'preferences':
        return (
          <motion.div
            key="preferences-form-wrap"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            <PreferencesForm
              initialData={preferencesData}
              onSave={(updated) => setPreferencesData(updated as any)}
            />
          </motion.div>
        );
      case 'notifications':
        return (
          <motion.div
            key="notifications-form-wrap"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            <NotificationToggles
              initialData={notificationData}
              onSave={(updated) => setNotificationData(updated)}
            />
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 text-slate-905 dark:text-zinc-100 max-w-5xl mx-auto pb-10">
      
      {/* 1. Page Header */}
      <div className="border-b border-slate-100 dark:border-white/5 pb-5 select-none">
        <h1 className="text-xl font-black tracking-tight font-display text-slate-950 dark:text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-violet-555" />
          <span>Workspace Settings</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Configure profile workspace, default scheduling behaviors, and notification pipelines.
        </p>
      </div>

      {/* 2. Responsive Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Left Column Sidebar (4 Cols) */}
        <div className="md:col-span-4" id="settings-tabs-sidebar-col">
          <SettingsTabs activeTab={activeTab} onTabChange={setActiveTab} />
        </div>

        {/* Right Active Configuration Card (8 Cols) */}
        <div className="md:col-span-8 overflow-hidden min-h-[300px]" id="settings-forms-content-col">
          <AnimatePresence mode="wait">
            {renderActiveCard()}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
