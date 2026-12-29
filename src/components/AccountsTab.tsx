/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Linkedin, 
  Twitter, 
  Instagram, 
  Facebook, 
  Plus, 
  Trash2, 
  CheckCircle, 
  Link,
  ShieldCheck,
  Smartphone,
  Eye,
  Settings
} from 'lucide-react';
import { SocialAccount } from '../types';

interface AccountsTabProps {
  accounts: SocialAccount[];
  onToggleConnect: (id: string) => void;
  onAddAccount: (platform: SocialAccount['platform'], username: string) => void;
}

export default function AccountsTab({ accounts, onToggleConnect, onAddAccount }: AccountsTabProps) {
  const [showAddDeck, setShowAddDeck] = useState(false);
  const [platformInput, setPlatformInput] = useState<SocialAccount['platform']>('linkedin');
  const [usernameInput, setUsernameInput] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;

    onAddAccount(platformInput, usernameInput.trim());
    setUsernameInput('');
    setShowAddDeck(false);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Intro section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-white/10 shadow-sm">
        <div className="space-y-1">
          <h2 className="font-display font-bold text-sm text-slate-950 dark:text-white flex items-center space-x-2">
            <Users className="w-4 h-4 text-violet-500" />
            <span>Connected Channel Registrate</span>
          </h2>
          <p className="text-xs text-slate-500">
            Authorize new platform routes. Social Copilot can distribute curated posts to all profiles simultaneously.
          </p>
        </div>

        <button 
          onClick={() => setShowAddDeck(!showAddDeck)}
          id="channels-add-new-btn-toggle"
          className="px-4 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Connect New Profile</span>
        </button>
      </div>

      {/* Add New Integration Popup Panel */}
      <AnimatePresence>
        {showAddDeck && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleCreate} className="p-5 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 gap-4 flex flex-col sm:flex-row sm:items-end justify-between shadow-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Select Social Network
                  </label>
                  <select 
                    value={platformInput}
                    onChange={(e) => setPlatformInput(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 outline-none cursor-pointer dark:text-white"
                  >
                    <option value="linkedin">LinkedIn Channel</option>
                    <option value="twitter">Twitter / X Profile</option>
                    <option value="instagram">Instagram Professional</option>
                    <option value="facebook">Facebook Brand Page</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Profile Handle / username
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-mono text-xs">@</span>
                    <input 
                      type="text" 
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="e.g. enterprise_co"
                      id="channels-new-username-input"
                      className="w-full pl-7 pr-3 py-2.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 outline-none dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddDeck(false)}
                  className="px-3 py-2 text-xs text-slate-500 hover:bg-slate-100 rounded-xl transition"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={!usernameInput.trim()}
                  id="channels-add-new-btn-submit"
                  className="px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow transition"
                >
                  Link Network Page
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Connection layout list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="channels-cards-grid">
        {accounts.map((acc) => (
          <div 
            key={acc.id}
            className="p-6 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between"
            id={`channel-integration-card-${acc.id}`}
          >
            <div>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3.5">
                  <div className="p-2 bg-slate-50 dark:bg-slate-950 border border-slate-150-dark:border-slate-800 rounded-xl">
                    {acc.platform === 'twitter' && <Twitter className="w-5 h-5 text-sky-400" />}
                    {acc.platform === 'linkedin' && <Linkedin className="w-5 h-5 text-blue-600" />}
                    {acc.platform === 'instagram' && <Instagram className="w-5 h-5 text-pink-600" />}
                    {acc.platform === 'facebook' && <Facebook className="w-5 h-5 text-sky-650" />}
                  </div>

                  <div>
                    <h3 className="font-display font-extrabold text-xs text-slate-950 dark:text-white flex items-center space-x-1">
                      <span>@{acc.username}</span>
                      {acc.isConnected && (
                        <span className="w-3.5 h-3.5 bg-violet-500 text-white rounded-full flex items-center justify-center text-[7.5px] font-bold shadow-xs">✓</span>
                      )}
                    </h3>
                    <p className="text-[10px] text-slate-450 uppercase font-medium tracking-wide">{acc.platform} channel</p>
                  </div>
                </div>

                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold ${acc.isConnected ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-slate-100 text-slate-400'}`}>
                  {acc.isConnected ? 'Connected' : 'Unlinked'}
                </span>
              </div>

              {/* Followers Metric */}
              <div className="py-4 border-y border-slate-100 dark:border-slate-800/80 my-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">Organic Contacts</span>
                  <div className="text-xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
                    {acc.isConnected ? acc.followers.toLocaleString() : '—'}
                  </div>
                </div>
                {acc.isConnected && (
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-emerald-500 flex items-center justify-end font-mono">
                      <span>+4.2%</span>
                    </span>
                    <span className="text-[9px] text-slate-405 font-medium block">past 7 days</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[10px] text-slate-450 font-medium flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>Encrypted API Auth</span>
              </span>

              <button 
                onClick={() => onToggleConnect(acc.id)}
                id={`toggle-connect-channel-btn-${acc.id}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${acc.isConnected ? 'border border-slate-200 dark:border-slate-800 text-red-500 hover:bg-slate-50 dark:hover:bg-slate-950' : 'bg-violet-600 text-white shadow-xs hover:bg-violet-750'}`}
              >
                {acc.isConnected ? 'Link Down' : 'Reconnect'}
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
