/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart4, 
  Calendar, 
  MessageSquare, 
  Users, 
  CreditCard, 
  Settings, 
  Sparkles, 
  Plus, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  Bell, 
  LogOut, 
  ChevronRight,
  Check,
  AlertCircle,
  FolderOpen,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { DashboardTab, NotificationItem } from '../types';

interface DashboardShellProps {
  children: React.ReactNode;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  user: { email: string; name: string; plan: 'free' | 'premium' } | null;
  onLogout: () => void;
  onCreatePostClick: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
}

export default function DashboardShell({ 
  children, 
  activeTab, 
  onTabChange, 
  theme, 
  toggleTheme, 
  user, 
  onLogout,
  onCreatePostClick,
  notifications,
  onMarkNotificationRead
}: DashboardShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('sc_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sc_sidebar_collapsed', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const menuItems = [
    { id: 'overview' as DashboardTab, label: 'Dashboard', icon: <BarChart4 className="w-4 h-4" /> },
    { id: 'calendar' as DashboardTab, label: 'Calendar', icon: <Calendar className="w-4 h-4" /> },
    { id: 'posts' as DashboardTab, label: 'All Posts', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'autoreply' as DashboardTab, label: 'Auto-Reply', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'accounts' as DashboardTab, label: 'Accounts', icon: <Users className="w-4 h-4" /> },
    { id: 'billing' as DashboardTab, label: 'Billing', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'settings' as DashboardTab, label: 'Settings', icon: <Settings className="w-4 h-4" /> }
  ];

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  const getPageTitle = () => {
    switch (activeTab) {
      case 'overview': return 'Overview';
      case 'calendar': return 'Calendar Strategy';
      case 'posts': return 'Campaign Registry';
      case 'autoreply': return 'AI Auto-Response';
      case 'accounts': return 'Channel Registry';
      case 'billing': return 'Billing & Invoices';
      case 'settings': return 'Workspace Settings';
      default: return 'Overview';
    }
  };

  return (
    <div className="h-screen bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 flex relative overflow-hidden bg-dot-pattern">
      {/* Decorative Blur Blobs for Frosted Glass popping */}
      <div className="fixed -bottom-32 -left-32 w-96 h-96 bg-violet-600/10 dark:bg-violet-600/20 blur-[128px] rounded-full pointer-events-none z-0" />
      <div className="fixed -top-32 -right-32 w-96 h-96 bg-indigo-600/10 dark:bg-indigo-600/20 blur-[128px] rounded-full pointer-events-none z-0" />
      
      {/* 1. DESKTOP SIDEBAR (LEFT) - Fixed viewport height, stationary & collapsible */}
      <aside
        className={`hidden lg:flex flex-col glass-sidebar shrink-0 h-screen justify-between select-none z-10 transition-all duration-300 ease-in-out overflow-hidden ${
          sidebarCollapsed
            ? 'w-0 opacity-0 border-r-0 pointer-events-none'
            : 'w-64 opacity-100 border-r border-slate-200/50 dark:border-white/10'
        }`}
      >
        <div className="w-64 flex flex-col justify-between h-full">
        {/* Top Header Logo */}
        <div>
          <div className="h-16 px-5 border-b border-slate-150/50 dark:border-white/5 flex items-center justify-between">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-500/10 shrink-0">
                <Sparkles className="w-4.5 h-4.5 text-white animate-pulse" />
              </div>
              <span className="font-display font-extrabold text-base bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent truncate">
                Social Copilot
              </span>
            </div>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              id="sidebar-collapse-btn"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  id={`sidebar-tab-lnk-${item.id}`}
                  className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${isActive ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/5 dark:hover:bg-white/5'}`}
                >
                  <span className={`${isActive ? 'text-white' : 'text-slate-400'}`}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom CTA & Quick profile signout in sidebar */}
        <div className="p-4 border-t border-slate-150/50 dark:border-white/5 bg-white/10 dark:bg-black/10">
          <button
            onClick={onCreatePostClick}
            id="sidebar-add-new-post-btn"
            className="w-full py-2.5 mb-4 rounded-xl text-xs font-extrabold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-90 shadow-lg shadow-violet-500/15 hover:scale-[1.01] transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Post</span>
          </button>

          <div className="flex items-center justify-between p-2 rounded-xl bg-white/20 dark:bg-white/5 border border-slate-200/40 dark:border-white/5 shadow-xs">
            <div className="flex items-center space-x-2.5 min-w-0 pr-2">
              <div className="w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-950/40 text-violet-750 dark:text-violet-300 flex items-center justify-center text-xs font-bold leading-none shrink-0 font-mono">
                {user?.name?.substring(0, 2).toUpperCase() || 'P'}
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-extrabold text-slate-805 dark:text-white truncate">{user?.name || 'Copilot User'}</span>
                <span className="block text-[9px] text-slate-400 truncate">{user?.email || 'user@copilot.ci'}</span>
              </div>
            </div>
            
            <button 
              onClick={onLogout}
              title="Sign Out"
              aria-label="Terminate session"
              id="sidebar-signout-btn"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-slate-950 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        </div>
      </aside>

      {/* 2. MOBILE HAMBURGER DRAWER */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />

            {/* Sidebar content drawer */}
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-64 max-w-xs bg-white dark:bg-slate-900 h-full flex flex-col justify-between border-r border-slate-200 dark:border-slate-800 shadow-xl"
            >
              <div>
                <div className="h-16 px-5 border-b border-slate-150 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-display font-extrabold text-sm text-slate-905 dark:text-white">Social Copilot</span>
                  </div>
                  <button 
                    onClick={() => setMobileSidebarOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="p-4 space-y-1">
                  {menuItems.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => { onTabChange(item.id); setMobileSidebarOpen(false); }}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${isActive ? 'bg-violet-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'}`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Mobile Sidebar Botton */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-850">
                <button
                  onClick={() => { onCreatePostClick(); setMobileSidebarOpen(false); }}
                  className="w-full py-2.5 mb-4 rounded-xl text-xs font-bold text-white bg-violet-605 flex items-center justify-center space-x-1.5 cursor-pointer bg-violet-605 bg-gradient-to-r from-violet-600 to-fuchsia-600"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Post</span>
                </button>

                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-700 truncate">{user?.name || 'Pilot User'}</span>
                  <button onClick={onLogout} className="text-slate-405 hover:text-red-500 cursor-pointer">
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. MAIN WRAPPER: Header & Content rendering (independent scroll) */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden z-10">
        
        {/* TOP NAVBAR / HEADER */}
        <header className="shrink-0 z-40 glass-nav border-b border-slate-150/50 dark:border-white/5 h-16 flex items-center justify-between gap-2 px-3 sm:px-6 scroll-header">
          
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            {/* Mobile Sidebar open clicker */}
            <button 
              onClick={() => setMobileSidebarOpen(true)}
              id="header-mobile-hamburger-btn"
              className="p-1.5 shrink-0 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Desktop Sidebar expand button (shown when collapsed) */}
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                id="header-sidebar-expand-btn"
                className="hidden lg:inline-flex items-center justify-center p-1.5 shrink-0 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 border border-slate-200/70 dark:border-white/10 transition cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            {/* Breadcrumb title */}
            <div className="flex items-center space-x-1.5 text-xs text-slate-550 dark:text-slate-401 select-none min-w-0">
              <span className="hidden sm:inline font-semibold text-slate-400">Workspace</span>
              <ChevronRight className="hidden sm:inline w-3 h-3 text-slate-350 shrink-0" />
              <span className="font-extrabold font-display text-slate-900 dark:text-white text-sm truncate">{getPageTitle()}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
            
            {/* Context New post call to action */}
            <button
              onClick={onCreatePostClick}
              id="header-new-post-ctabtn"
              className="hidden sm:flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-50 text-violet-750 border border-violet-100 hover:bg-violet-100 dark:bg-violet-950/20 dark:border-violet-900/30 dark:text-violet-300 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4.5 h-4.5" />
              <span>New Post</span>
            </button>

            {/* Simulated Live Theme Toggle */}
            <button 
              onClick={toggleTheme}
              id="header-theme-toggle-btn"
              aria-label="Toggle Theme Mode"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-950 border border-slate-150 dark:border-slate-850 cursor-pointer transition_colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Trigger Bell with drop */}
            <div className="relative">
              <button 
                onClick={() => { setShowNotificationsDropdown(!showNotificationsDropdown); setShowUserDropdown(false); }}
                id="header-notifications-bell"
                aria-label="View notifications queue"
                className="p-2 rounded-xl text-slate-505 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-950 border border-slate-150 dark:border-slate-850 cursor-pointer relative"
              >
                <Bell className="w-4 h-4 animate-swing" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900 animate-pulse" />
                )}
              </button>

              <AnimatePresence>
                {showNotificationsDropdown && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-80 glass-modal border border-slate-150/50 dark:border-white/10 rounded-2xl shadow-2xl p-4 overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-855 mb-2 font-display">
                      <span className="text-xs font-bold text-slate-950 dark:text-white">Workspace Notifications</span>
                      <span className="text-[9px] font-bold text-violet-550 bg-violet-50 dark:bg-violet-950/40 px-1.5 py-0.5 rounded text-violet-650">
                        {unreadNotificationsCount} unread
                      </span>
                    </div>

                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-405">All clear! No current updates threads.</div>
                      ) : (
                        notifications.map((notify) => (
                          <div 
                            key={notify.id} 
                            onClick={() => onMarkNotificationRead(notify.id)}
                            className={`p-2.5 rounded-lg border text-left cursor-pointer transition flex items-start space-x-2.5 ${notify.read ? 'bg-slate-50/40 dark:bg-slate-950/20 border-slate-100 dark:border-slate-900 opacity-60' : 'bg-violet-50/10 dark:bg-violet-950/10 border-violet-100 dark:border-violet-900/60'}`}
                          >
                            <div className="p-1 rounded bg-white dark:bg-slate-950 mt-0.5 shadow-xs border">
                              {notify.type === 'success' ? <Check className="text-emerald-505 w-3 h-3" /> : <AlertCircle className="text-amber-500 w-3 h-3" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-[10px] font-bold text-slate-905 dark:text-white leading-normal">{notify.title}</div>
                              <p className="text-[9px] text-slate-500 truncate leading-none mt-0.5">{notify.description}</p>
                              <span className="text-[8px] text-slate-400 block mt-1 font-mono">{notify.timestamp}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Quick avatar click profile toggle */}
            <div className="relative">
              <button 
                onClick={() => { setShowUserDropdown(!showUserDropdown); setShowNotificationsDropdown(false); }}
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 p-[1px] cursor-pointer"
                id="header-user-avatar-trigger"
              >
                <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center font-bold text-xs text-slate-800 dark:text-slate-100">
                  {user?.name?.substring(0,2).toUpperCase() || 'P'}
                </div>
              </button>

              <AnimatePresence>
                {showUserDropdown && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-52 glass-modal border border-slate-150/50 dark:border-white/10 rounded-2xl shadow-2xl p-3 z-50 font-sans"
                  >
                    <div className="p-2 border-b border-slate-100 dark:border-slate-855 mb-2.5">
                      <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">{user?.name || 'Ryan Son'}</span>
                      <span className="block text-[10px] text-slate-450 truncate">{user?.email || 'sonryan82@gmail.com'}</span>
                    </div>
                    
                    <button
                      onClick={() => { onTabChange('settings'); setShowUserDropdown(false); }}
                      className="w-full text-left p-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-355 hover:bg-slate-50 dark:hover:bg-slate-950 flex items-center space-x-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Account Setup</span>
                    </button>

                    <button
                      onClick={() => { onTabChange('billing'); setShowUserDropdown(false); }}
                      className="w-full text-left p-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-355 hover:bg-slate-50 dark:hover:bg-slate-950 flex items-center space-x-2 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Billing Portal</span>
                    </button>

                    <hr className="border-slate-100 dark:border-slate-850 my-1.5" />

                    <button
                      onClick={onLogout}
                      className="w-full text-left p-2 rounded-lg text-xs font-bold text-red-500 hover:bg-rose-50 dark:hover:bg-slate-950 flex items-center space-x-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out Space</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>

        </header>

        {/* CONTAINER WORKSPACE STAGE CONTENT */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden relative bg-slate-50/45 dark:bg-slate-950/20">
          <div className="p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
            {/* Framer motion page transition container */}
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {children}
            </motion.div>
          </div>
        </main>

      </div>

    </div>
  );
}
