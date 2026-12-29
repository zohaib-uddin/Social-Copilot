/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Settings, Shield, Cpu, Bell, Volume2, Save, Sparkles, CheckCircle2 } from 'lucide-react';

interface SettingsTabProps {
  userEmail: string;
  userName: string;
  onUpdateName: (name: string) => void;
}

export default function SettingsTab({ userEmail, userName, onUpdateName }: SettingsTabProps) {
  const [name, setName] = useState(userName);
  const [selectedTimeZone, setSelectedTimeZone] = useState('GMT-5 (EST)');
  const [defaultTone, setDefaultTone] = useState('Professional');
  const [enableReplyScan, setEnableReplyScan] = useState(true);
  const [enableNotificationBells, setEnableNotificationBells] = useState(true);
  const [showSaveBanner, setShowSaveBanner] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateName(name);
    setShowSaveBanner(true);
    setTimeout(() => {
      setShowSaveBanner(false);
    }, 2500);
  };

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in text-slate-900 dark:text-slate-100" id="settings-tab-panel">
      {showSaveBanner && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs flex items-center space-x-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span className="font-semibold">Settings parameters updated successfully! Changes saved instantly.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Core Profile Box */}
        <div className="p-6 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Settings className="w-4.5 h-4.5 text-violet-500" />
            <h3 className="font-display font-bold text-sm text-slate-905 dark:text-white">General Account Parameters</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Primary Account Name
              </label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                id="settings-input-name"
                className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-violet-500/50 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Primary Notification Email Address
              </label>
              <input 
                type="email" 
                disabled
                value={userEmail || 'sonryan82@gmail.com'}
                placeholder="you@domain.com"
                className="w-full p-2.5 text-xs bg-slate-100/40 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-400 cursor-not-allowed"
              />
              <span className="text-[9.5px] text-slate-450 mt-1 block">Account logins are synchronized securely.</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Publishing Timezone
              </label>
              <select 
                value={selectedTimeZone}
                onChange={(e) => setSelectedTimeZone(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none dark:text-white cursor-pointer"
              >
                <option value="GMT-5 (EST)">GMT-5 (EST) / Eastern Standard</option>
                <option value="GMT+0 (UTC)">GMT+0 (UTC) / London Universal</option>
                <option value="GMT+8 (SGT)">GMT+8 (SGT) / Singapore Standard</option>
                <option value="GMT+9 (JST)">GMT+9 (JST) / Tokyo Standard</option>
              </select>
            </div>
          </div>
        </div>

        {/* AI Copilot Configuration Box */}
        <div className="p-6 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4 font-sans">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Cpu className="w-4.5 h-4.5 text-violet-500 animate-pulse" />
            <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white">AI Copilot & Writing Agent Setup</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 select-none text-slate-500">
                Default Copilot Voice Tone
              </label>
              <select 
                value={defaultTone}
                onChange={(e) => setDefaultTone(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none dark:text-white cursor-pointer"
              >
                <option value="Viral Buzz">Viral Buzz / Energetic with Emoticon Hooks</option>
                <option value="Professional">Professional / High Authority Technical Pitch</option>
                <option value="Inspiring">Inspiring / Storytelling Journey & Advice</option>
                <option value="Casual Friend">Casual / Sincere Brief updates</option>
              </select>
              <span className="text-[9px] text-slate-400 mt-1 block">Default copywriting presets preloaded during custom composers.</span>
            </div>

            <div className="space-y-3.5">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Autonomous Behaviours</span>
              
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-805 block">Background comment stream parsing</span>
                  <span className="text-[9.5px] text-slate-500 leading-none">Auto scans for keyword responder triggers</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEnableReplyScan(!enableReplyScan)}
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus:outline-none ${enableReplyScan ? 'bg-violet-650' : 'bg-slate-350'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${enableReplyScan ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-805 block">Critical warning notifications</span>
                  <span className="text-[9.5px] text-slate-500 leading-none">Notify when profile connections sync-down</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEnableNotificationBells(!enableNotificationBells)}
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus:outline-none ${enableNotificationBells ? 'bg-violet-650' : 'bg-slate-350'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${enableNotificationBells ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Security / System compliance alert */}
        <div className="p-6 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 font-sans shadow-xs">
          <div className="flex items-center space-x-2 text-slate-505 mb-2">
            <Shield className="w-4 h-4 text-violet-500" />
            <span className="text-xs font-bold font-display text-slate-800 dark:text-slate-300">Vault & Credentials safety Compliance</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-normal">
            Private token hashes and integrated social handles connected APIs are strictly secured leveraging our server-side proxy encryption. We do not transmit secret keys directly to browser console threads. Change parameters securely.
          </p>
        </div>

        {/* Save button floating row */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            id="settings-save-submit"
            className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>

      </form>
    </div>
  );
}
