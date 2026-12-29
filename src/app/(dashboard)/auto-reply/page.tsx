import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSafeUser } from '../../../lib/clerk-bridge';
import { 
  Sparkles, Sliders, Info, Plus, Trash2, Edit2, CheckCircle2, XCircle, Search, 
  Settings, Server, Tag, ShieldCheck, UserCheck, RefreshCw, Layers, 
  HelpCircle, MessageSquare, AlertTriangle, Eye, Globe, ChevronDown, Check,
  X, PlayCircle, ExternalLink, Timer
} from 'lucide-react';

interface AutoCommentRule {
  id: string;
  userId: string;
  name: string;
  keywords: string[];
  replyTemplate: string;
  platforms: string[];
  accountIds: string[];
  isActive: boolean;
  replyDelayMinutes?: number;
  maxRetries?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface AutoCommentLog {
  id: string;
  ruleId: string;
  platform: string;
  platformPostId: string;
  platformCommentId: string;
  commenterName: string;
  commentText: string;
  matchedKeywords: string[];
  replyText: string;
  status: 'success' | 'failed' | 'pending' | 'processing';
  errorMessage: string | null;
  createdAt: string;
  scheduledAt?: string;
  repliedAt?: string;
  retryCount?: number;
  replyUrl?: string;
  postPlatformId?: string;
}

interface AutoCommentSettings {
  id?: string;
  userId?: string;
  pollingInterval: number;
  maxRepliesPerHour: number;
  excludeKeywords: string[];
  replyToOwnComments: boolean;
  enableAiReplies: boolean;
  aiModel: string;
}

interface SocialAccount {
  id: string;
  platform: string;
  accountName: string;
  platformAccountId: string;
  isConnected: boolean;
  username?: string;
}

function CountdownTimer({ targetTime }: { targetTime: string }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date().getTime();
      const target = new Date(targetTime).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft('Replying now...');
        return;
      }

      const scaleMin = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const scaleSec = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(`Replying in ${scaleMin}m ${scaleSec}s`);
    };

    calculateTime();
    const timerId = setInterval(calculateTime, 1000);
    return () => clearInterval(timerId);
  }, [targetTime]);

  return (
    <span className="font-mono text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950/20 px-2 py-0.5 rounded-lg border border-amber-250 dark:border-amber-900/30 flex items-center space-x-1 font-bold animate-pulse">
      <Timer className="w-3.5 h-3.5 text-amber-500 animate-spin" />
      <span>{timeLeft}</span>
    </span>
  );
}

export default function AutoReplyPage() {
  const { user } = useSafeUser();
  const userId = user?.id || 'user_dev';

  const [activeTab, setActiveTab] = useState<'rules' | 'logs' | 'settings'>('rules');
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [rules, setRules] = useState<AutoCommentRule[]>([]);
  const [logs, setLogs] = useState<AutoCommentLog[]>([]);
  const [settings, setSettings] = useState<AutoCommentSettings>({
    pollingInterval: 5,
    maxRepliesPerHour: 50,
    excludeKeywords: [],
    replyToOwnComments: false,
    enableAiReplies: true,
    aiModel: 'gemini-3.5-flash',
  });
  
  // Stats indicators
  const [stats, setStats] = useState({
    totalMatched: 0,
    totalReplied: 0,
    activeRulesCount: 0,
    successRate: 100,
  });

  // State handles
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Search/Filters lists options
  const [searchLogQuery, setSearchLogQuery] = useState('');
  const [logPlatformFilter, setLogPlatformFilter] = useState<string>('all');
  const [logStatusFilter, setLogStatusFilter] = useState<string>('all');

  // Trigger rule editing modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutoCommentRule | null>(null);

  // Rule specific states configurations
  const [ruleName, setRuleName] = useState('');
  const [rulesKeywords, setRulesKeywords] = useState<string[]>([]);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [ruleTemplate, setRuleTemplate] = useState('Hi {commenter}! Thank you for your feedback! 🚀');
  const [rulePlatforms, setRulePlatforms] = useState<string[]>(['facebook']);
  const [ruleAccountIds, setRuleAccountIds] = useState<string[]>(['all']);
  const [ruleReplyDelayMinutes, setRuleReplyDelayMinutes] = useState(5);
  const [ruleMaxRetries, setRuleMaxRetries] = useState(3);

  const [excludeKeywordInput, setExcludeKeywordInput] = useState('');
  const [isRefreshingLogs, setIsRefreshingLogs] = useState(false);

  // Trigger push alert helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Mount API requests loads
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Server Sent Events Connection for instant state feeds sync
  useEffect(() => {
    const sse = new EventSource('/api/auto-comments/events');

    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('[SSE Event Hub]', data);

        if (data.type === 'NEW_COMMENT') {
          showToast(data.message, 'info');
          // Add newly matched pending item to the logs in UI instantly
          setLogs(prev => {
            const index = prev.findIndex(item => item.platformCommentId === data.comment.id);
            if (index !== -1) return prev;
            return [{
              id: data.comment.id,
              ruleId: data.comment.ruleId || 'rule_def',
              platform: data.comment.platform,
              platformPostId: '',
              platformCommentId: data.comment.id,
              commenterName: data.comment.commenterName,
              commentText: data.comment.commentText,
              matchedKeywords: [],
              replyText: 'AI drafting...',
              status: 'pending',
              errorMessage: null,
              createdAt: new Date().toISOString(),
              scheduledAt: data.comment.scheduledAt,
            }, ...prev];
          });
          // Refresh statistics
          fetch(`/api/auto-comments/stats?userId=${userId}`)
            .then(r => r.json())
            .then(res => {
              if (res.success) setStats(res.data);
            });
        } else if (data.type === 'REPLY_POSTED') {
          showToast(data.message, 'success');
          // Update item state to green Success
          setLogs(prev => prev.map(item => item.id === data.logId ? { ...item, status: 'success', replyUrl: data.replyUrl, errorMessage: null } : item));
          // Refresh statistics
          fetch(`/api/auto-comments/stats?userId=${userId}`)
            .then(r => r.json())
            .then(res => {
              if (res.success) setStats(res.data);
            });
        } else if (data.type === 'REPLY_FAILED') {
          showToast(data.message, 'error');
          // Update item to Failed error
          setLogs(prev => prev.map(item => item.id === data.logId ? { ...item, status: 'failed', errorMessage: 'Execution limit or credentials error.' } : item));
        }
      } catch (err) {
        console.error('[SSE Parse Exception]', err);
      }
    };

    sse.onerror = (e) => {
      console.warn('SSE disconnected, browser will attempt reconnection.', e);
    };

    return () => {
      sse.close();
    };
  }, []);

  // Real-time automatic polling fallback hook - Sync and refresh DB data every 10s
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        const [logsRes, statsRes] = await Promise.all([
          fetch(`/api/auto-comments/logs?userId=${userId}`).then(r => r.json()),
          fetch(`/api/auto-comments/stats?userId=${userId}`).then(r => r.json()),
        ]);
        if (logsRes.success && logsRes.data) {
          setLogs(logsRes.data);
        }
        if (statsRes.success && statsRes.data) {
          setStats(statsRes.data);
        }
      } catch (err) {
        console.warn('[AutoComment Database Poller Backup Failed]', err);
      }
    }, 10000);

    return () => clearInterval(pollInterval);
  }, [userId]);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const [accountsRes, rulesRes, settingsRes, logsRes, statsRes] = await Promise.all([
        fetch(`/api/social-accounts?userId=${userId}`).then(r => r.json()),
        fetch(`/api/auto-comments/rules?userId=${userId}`).then(r => r.json()),
        fetch(`/api/auto-comments/settings?userId=${userId}`).then(r => r.json()),
        fetch(`/api/auto-comments/logs?userId=${userId}`).then(r => r.json()),
        fetch(`/api/auto-comments/stats?userId=${userId}`).then(r => r.json()),
      ]);

      if (accountsRes.success) setAccounts(accountsRes.accounts || []);
      if (rulesRes.success) setRules(rulesRes.data || []);
      if (settingsRes.success) setSettings(settingsRes.data);
      if (logsRes.success) setLogs(logsRes.data || []);
      if (statsRes.success) setStats(statsRes.data);
    } catch (err) {
      console.error('[Dashboard fetch exception]', err);
      showToast('Connection failed: Check if background application is active.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshLogsAndStats = async () => {
    setIsRefreshingLogs(true);
    try {
      const [logsRes, statsRes] = await Promise.all([
        fetch(`/api/auto-comments/logs?userId=${userId}`).then(r => r.json()),
        fetch(`/api/auto-comments/stats?userId=${userId}`).then(r => r.json()),
      ]);
      if (logsRes.success) setLogs(logsRes.data || []);
      if (statsRes.success) setStats(statsRes.data);
      showToast('Activity logger metrics refreshed successfully.', 'success');
    } catch (_) {
      showToast('Could not reload logged parameters.', 'error');
    } finally {
      setIsRefreshingLogs(false);
    }
  };

  const triggerTestPoll = async () => {
    showToast('Evaluating rules on live feeds... (NO dummy comments used)', 'info');
    try {
      const res = await fetch('/api/auto-comments/scan-and-simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId }),
      });
      
      const resData = await res.json();
      if (resData.success) {
        showToast(resData.message || 'Comments scanned and simulated successfully!', 'success');
        refreshLogsAndStats();
        const rulesRes = await fetch(`/api/auto-comments/rules?userId=${userId}`).then(r => r.json());
        if (rulesRes.success) setRules(rulesRes.data);
      } else {
        showToast(resData.error || 'Failed scanning platform feeds.', 'error');
      }
    } catch (err) {
      showToast('Failed to check comments via API endpoint.', 'error');
    }
  };

  const handleManualRetry = async (logId: string) => {
    showToast('Forcing instant reply trigger... (Bypassing delayed queues)', 'info');
    try {
      const res = await fetch(`/api/auto-comments/logs/${logId}/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Successfully forced immediate dispatch!', 'success');
        refreshLogsAndStats();
      } else {
        showToast(data.error || 'Trigger failed.', 'error');
      }
    } catch (_) {
      showToast('Could not schedule urgent retry.', 'error');
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      showToast('Rule Name is required.', 'error');
      return;
    }
    if (rulesKeywords.length === 0) {
      showToast('At least one keyword trigger is required.', 'error');
      return;
    }
    if (!ruleTemplate.trim()) {
      showToast('Guidelines response template is required.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const body = {
        id: editingRule?.id || undefined,
        userId: userId,
        name: ruleName.trim(),
        keywords: rulesKeywords,
        replyTemplate: ruleTemplate.trim(),
        platforms: rulePlatforms,
        accountIds: ruleAccountIds,
        isActive: editingRule ? editingRule.isActive : true,
        replyDelayMinutes: ruleReplyDelayMinutes,
        maxRetries: ruleMaxRetries,
      };

      const res = await fetch('/api/auto-comments/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        showToast(editingRule ? 'Rule updated!' : 'Auto-reply rule created!', 'success');
        setIsModalOpen(false);
        setEditingRule(null);
        
        const updatedRules = await fetch(`/api/auto-comments/rules?userId=${userId}`).then(r => r.json());
        if (updatedRules.success) setRules(updatedRules.data || []);
        const updatedStats = await fetch(`/api/auto-comments/stats?userId=${userId}`).then(r => r.json());
        if (updatedStats.success) setStats(updatedStats.data);
      } else {
        showToast(data.error || 'Problem saving auto-reply rule.', 'error');
      }
    } catch (err) {
      showToast('Failed executing compile definitions request.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleRule = async (rule: AutoCommentRule) => {
    try {
      const updatedItem = { ...rule, isActive: !rule.isActive };
      const res = await fetch('/api/auto-comments/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem),
      });
      const data = await res.json();
      if (data.success) {
        setRules(rules.map(r => r.id === rule.id ? updatedItem : r));
        showToast(`Rule "${rule.name}" is now ${!rule.isActive ? 'Active' : 'Muted'}.`, 'success');
        const updatedStats = await fetch(`/api/auto-comments/stats?userId=${userId}`).then(r => r.json());
        if (updatedStats.success) setStats(updatedStats.data);
      }
    } catch (_) {
      showToast('Could not modify active state.', 'error');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm('Are you sure you want to permanently delete this auto-reply rule?')) return;
    try {
      const res = await fetch(`/api/auto-comments/rules/${ruleId}?userId=${userId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setRules(rules.filter(r => r.id !== ruleId));
        showToast('Rule deleted successfully.', 'success');
        const updatedStats = await fetch(`/api/auto-comments/stats?userId=${userId}`).then(r => r.json());
        if (updatedStats.success) setStats(updatedStats.data);
      }
    } catch (_) {
      showToast('Could not remove automated rule.', 'error');
    }
  };

  const handleSaveSettings = async (updatedSettings: AutoCommentSettings) => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/auto-comments/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId, ...updatedSettings }),
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.data);
        showToast('Global capacity ceilings updated.', 'success');
      } else {
        showToast(data.error || 'Error saving settings.', 'error');
      }
    } catch (_) {
      showToast('Failed to modify global configurations.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddRuleKeyword = () => {
    const word = newKeywordInput.trim().toLowerCase();
    if (word && !rulesKeywords.includes(word)) {
      setRulesKeywords([...rulesKeywords, word]);
      setNewKeywordInput('');
    }
  };

  const handleRemoveRuleKeyword = (word: string) => {
    setRulesKeywords(rulesKeywords.filter(w => w !== word));
  };

  const handleAddExcludeWord = () => {
    const word = excludeKeywordInput.trim().toLowerCase();
    if (word && !settings.excludeKeywords.includes(word)) {
      const nextKeywords = [...settings.excludeKeywords, word];
      const nextSettings = { ...settings, excludeKeywords: nextKeywords };
      setSettings(nextSettings);
      setExcludeKeywordInput('');
      handleSaveSettings(nextSettings);
    }
  };

  const handleRemoveExcludeWord = (word: string) => {
    const nextKeywords = settings.excludeKeywords.filter(w => w !== word);
    const nextSettings = { ...settings, excludeKeywords: nextKeywords };
    setSettings(nextSettings);
    handleSaveSettings(nextSettings);
  };

  const openCreateModal = () => {
    setEditingRule(null);
    setRuleName('');
    setRulesKeywords(['pricing', 'demo']);
    setRuleTemplate('Hi {commenter}! Thanks for asking about {brand}. Let us know how we can help! ✨');
    setRulePlatforms(['facebook']);
    setRuleAccountIds(['all']);
    setRuleReplyDelayMinutes(5);
    setRuleMaxRetries(3);
    setIsModalOpen(true);
  };

  const openEditModal = (rule: AutoCommentRule) => {
    setEditingRule(rule);
    setRuleName(rule.name);
    setRulesKeywords(rule.keywords);
    setRuleTemplate(rule.replyTemplate);
    setRulePlatforms(rule.platforms);
    setRuleAccountIds(rule.accountIds);
    setRuleReplyDelayMinutes(rule.replyDelayMinutes || 5);
    setRuleMaxRetries(rule.maxRetries || 3);
    setIsModalOpen(true);
  };

  const filteredLogs = logs.filter(log => {
    const query = searchLogQuery.toLowerCase();
    const commentMatch = log.commentText.toLowerCase().includes(query) || 
                         log.commenterName.toLowerCase().includes(query) ||
                         log.replyText.toLowerCase().includes(query);
    
    const platformMatch = logPlatformFilter === 'all' || log.platform === logPlatformFilter;
    const statusMatch = logStatusFilter === 'all' || log.status === logStatusFilter;

    return commentMatch && platformMatch && statusMatch;
  });

  return (
    <div className="space-y-6 text-slate-900 dark:text-zinc-100 max-w-6xl mx-auto pb-16 font-sans">
      
      {/* Toast Alert */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-5 right-5 z-[100] flex items-center space-x-2.5 p-3 px-4 rounded-xl shadow-lg border text-xs font-semibold ${
              toast.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/95 dark:text-emerald-300 dark:border-emerald-900/50'
                : toast.type === 'error'
                  ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/95 dark:text-rose-300 dark:border-rose-900/50'
                  : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/95 dark:text-blue-300 dark:border-blue-900/50'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
            {toast.type === 'error' && <XCircle className="w-4 h-4 text-rose-500" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-blue-500" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Header Hero section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-5">
        <div>
          <div className="flex items-center space-x-2 text-violet-650 dark:text-violet-400 font-bold text-xs uppercase tracking-widest font-mono mb-1">
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-500" />
            <span>AI Automation Suite</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight font-display text-slate-950 dark:text-white flex items-center gap-2">
            AI Auto-Comment Copilot
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-xl">
            Automatically monitor and reply to comments on Facebook, Instagram, and YouTube. Powered by Gemini, controlled by keywords.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={triggerTestPoll}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-300 transition cursor-pointer flex items-center space-x-1.5"
            title="Force comment poll job on real platform feeds"
          >
            <PlayCircle className="w-4 h-4 text-violet-500" />
            <span>Scan Comments Now</span>
          </button>
          
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-violet-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-violet-700 hover:shadow-violet-500/10 transition cursor-pointer flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create Rule</span>
          </button>
        </div>
      </div>

      {/* 2. Top Stats Overview Bento Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/20 dark:bg-zinc-950/20 p-2 rounded-2xl border border-slate-200/50 dark:border-white/3">
        <div className="bg-white dark:bg-[#09090c] p-4 rounded-xl border border-slate-200/40 dark:border-white/5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 font-mono">Comments Monitored</span>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">{stats.totalMatched}</div>
          <div className="text-[10px] text-slate-400">Total keyword signals matches</div>
        </div>

        <div className="bg-white dark:bg-[#09090c] p-4 rounded-xl border border-slate-200/40 dark:border-white/5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 font-mono">Replies Dispatched</span>
            <div className="p-1 rounded-md bg-violet-50 dark:bg-violet-950/20"><MessageSquare className="w-3.5 h-3.5 text-violet-600" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono text-violet-600 dark:text-violet-400">{stats.totalReplied}</div>
          <div className="text-[10px] text-slate-400">Live replies successfully sent</div>
        </div>

        <div className="bg-white dark:bg-[#09090c] p-4 rounded-xl border border-slate-200/40 dark:border-white/5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 font-mono">Execution Rate</span>
            <div className="p-1 rounded-md bg-emerald-50 dark:bg-emerald-950/20"><ShieldCheck className="w-3.5 h-3.5 text-emerald-650" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono text-emerald-605 dark:text-emerald-400">{stats.successRate}%</div>
          <div className="text-[10px] text-slate-400">API trigger dispatch accuracy</div>
        </div>

        <div className="bg-white dark:bg-[#09090c] p-4 rounded-xl border border-slate-200/40 dark:border-white/5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 font-mono">Active Rules Modules</span>
            <div className="p-1 rounded-md bg-indigo-50 dark:bg-indigo-950/20"><Layers className="w-3.5 h-3.5 text-indigo-650" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono text-indigo-600 dark:text-indigo-400">{stats.activeRulesCount}</div>
          <div className="text-[10px] text-slate-400">Running keyword trigger blocks</div>
        </div>
      </div>

      {/* 3. Navigation Tabs and Active Scan Switch */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-200 dark:border-white/5 pb-2.5 gap-3">
        <div className="flex space-x-1 bg-slate-100 dark:bg-zinc-900/60 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('rules')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'rules' 
                ? 'bg-white dark:bg-[#0f0f12] text-slate-950 dark:text-white shadow-xs' 
                : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Rules Dashboard
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'logs' 
                ? 'bg-white dark:bg-[#0f0f12] text-slate-950 dark:text-white shadow-xs' 
                : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Activity Logs Feed ({logs.filter(l => l.status === 'pending').length} pending)
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'settings' 
                ? 'bg-white dark:bg-[#0f0f12] text-slate-950 dark:text-white shadow-xs' 
                : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Settings & Limits
          </button>
        </div>

        <div className="flex items-center space-x-1.5 text-[11px] text-slate-500 dark:text-zinc-400 italic">
          <Server className="w-3.5 h-3.5 text-violet-500 animate-pulse" />
          <span>Polling: {settings.pollingInterval}m evaluation window</span>
        </div>
      </div>

      {/* 4. Tab Layout Views */}
      <AnimatePresence mode="popLayout">
        
        {/* TAB 1: RULES PANEL */}
        {activeTab === 'rules' && (
          <motion.div
            key="rules-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {rules.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/5 bg-slate-50/20 dark:bg-zinc-950/10 flex flex-col items-center justify-center">
                <div className="p-4 bg-violet-50 dark:bg-violet-950/10 text-violet-650 rounded-2xl mb-4">
                  <Sliders className="w-8 h-8" />
                </div>
                <h3 className="font-extrabold text-base text-slate-850 dark:text-white">Configure Auto-Reply Guidelines</h3>
                <p className="text-slate-450 dark:text-zinc-400 text-xs max-w-sm mt-1.5 mb-6 leading-relaxed">
                  Provide automatic customer assistance on active threads. Add matching keywords (like pricing, support, or specs), and define AI reply blueprints instantly.
                </p>
                <button
                  onClick={openCreateModal}
                  className="px-5 py-2.5 bg-violet-600 text-white rounded-xl text-xs font-extrabold shadow-sm hover:bg-violet-750 transition duration-150 cursor-pointer"
                >
                  Create Your First Rule
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rules.map((rule) => {
                  const runningTotalCount = logs.filter(l => l.ruleId === rule.id).length;
                  const runningSucceeded = logs.filter(l => l.ruleId === rule.id && l.status === 'success').length;

                  return (
                    <div 
                      key={rule.id}
                      className="bg-white dark:bg-[#0c0c0f] border border-slate-200/60 dark:border-white/5 rounded-2xl p-5 hover:border-violet-500/35 transition-all duration-200 hover:shadow-xs relative"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="space-y-0.5">
                          <h4 className="font-bold text-sm text-slate-850 dark:text-white line-clamp-1">{rule.name}</h4>
                          <span className="text-[9px] text-slate-400 block font-mono">
                            Delay: {rule.replyDelayMinutes || 5} mins | Max Retries: {rule.maxRetries || 3}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleToggleRule(rule)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-150 ease-in-out focus:outline-none ${
                              rule.isActive ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-zinc-800'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-150 ease-in-out ${
                                rule.isActive ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mt-3">
                        {rule.keywords.map((kw) => (
                          <span 
                            key={kw}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 bg-violet-50 dark:bg-violet-950/20 text-violet-650 dark:text-violet-350 border border-violet-100/50 dark:border-violet-900/10 rounded-md font-mono text-[9px] font-semibold"
                          >
                            <Tag className="w-2.5 h-2.5 text-violet-400" />
                            <span>{kw}</span>
                          </span>
                        ))}
                      </div>

                      <div className="bg-slate-50 dark:bg-[#08080a] p-3 rounded-xl border border-slate-100 dark:border-white/2 mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-450 font-bold uppercase tracking-wider font-mono">
                          <span>Blueprint Reply Template</span>
                          <span className="text-violet-550 dark:text-violet-400 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-500" />
                            AI Powered
                          </span>
                        </div>
                        <p className="text-xs text-slate-650 dark:text-zinc-300 font-medium italic line-clamp-2">
                          "{rule.replyTemplate}"
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-white/5 pt-3.5 mt-4 text-center">
                        <div className="space-y-0.5">
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono">Channels</span>
                          <div className="text-[10px] font-extrabold text-slate-700 dark:text-zinc-350 capitalize truncate">
                            {rule.platforms.join(', ')}
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono">Total Triggers</span>
                          <div className="text-[10px] font-black text-slate-800 dark:text-white">
                            {runningTotalCount}
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono">Dispatched</span>
                          <div className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                            {runningSucceeded} success
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end space-x-1 border-t border-slate-100 dark:border-white/5 pt-3.5 mt-3">
                        <button
                          onClick={() => openEditModal(rule)}
                          className="p-1 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-350 transition text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
                          title="Edit rule config"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="p-1 px-2 text-rose-505 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg text-rose-600 transition text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
                          title="Delete rule permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: LIVE ACTIVITY LOGS */}
        {activeTab === 'logs' && (
          <motion.div
            key="logs-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-slate-50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-slate-200/60 dark:border-white/5">
              
              <div className="relative w-full md:w-80">
                <input
                  type="text"
                  placeholder="Search comments, users, or replies..."
                  value={searchLogQuery}
                  onChange={(e) => setSearchLogQuery(e.target.value)}
                  className="w-full text-xs p-2.5 pl-9 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-800 dark:text-white"
                />
                <Search className="w-4 h-4 text-slate-450 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <div className="flex items-center space-x-1">
                  <span className="text-[10px] text-slate-450 uppercase font-mono font-bold">Platform:</span>
                  <select
                    value={logPlatformFilter}
                    onChange={(e) => setLogPlatformFilter(e.target.value)}
                    className="p-1 px-2.5 text-xs bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-lg outline-none text-slate-705 dark:text-white font-medium select-none"
                  >
                    <option value="all">All Platforms</option>
                    <option value="facebook">Facebook Only</option>
                    <option value="instagram">Instagram Only</option>
                    <option value="youtube">YouTube Only</option>
                  </select>
                </div>

                <div className="flex items-center space-x-1">
                  <span className="text-[10px] text-slate-450 uppercase font-mono font-bold">Status:</span>
                  <select
                    value={logStatusFilter}
                    onChange={(e) => setLogStatusFilter(e.target.value)}
                    className="p-1 px-2.5 text-xs bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-lg outline-none text-slate-705 dark:text-white font-medium select-none"
                  >
                    <option value="all">All States</option>
                    <option value="pending">Pending Wait queue</option>
                    <option value="success">Successfully Replied</option>
                    <option value="failed">Failed Errors</option>
                  </select>
                </div>

                <button
                  onClick={refreshLogsAndStats}
                  disabled={isRefreshingLogs}
                  className="px-3 py-2 rounded-lg text-xs font-bold bg-violet-600 hover:bg-violet-750 text-white transition flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                  title="Reload logs data"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingLogs ? 'animate-spin' : ''}`} />
                  <span>Refresh Feed</span>
                </button>
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="p-16 text-center rounded-2xl bg-slate-50/20 dark:bg-zinc-950/10 border border-slate-100 dark:border-white/2">
                <Info className="w-8 h-8 text-slate-405 mx-auto mb-2.5 animate-pulse" />
                <h4 className="font-extrabold text-sm text-slate-800 dark:text-white">No Matching Activity Logged</h4>
                <p className="text-slate-450 dark:text-zinc-405 text-xs max-w-sm mt-1 mx-auto leading-relaxed">
                  Every real comment evaluated on your connected channels ("Rehan Gaming", "Khan") is logged here instantly with live status tracking.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredLogs.map((log) => (
                  <div 
                    key={log.id}
                    className="bg-white dark:bg-[#0c0c0f] border border-slate-205 dark:border-white/5 rounded-2xl p-5 space-y-4 shadow-xs relative hover:border-slate-300 dark:hover:border-white/10 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5 pb-3">
                      
                      <div className="flex items-center space-x-2.5">
                        <span className="text-[9px] font-black uppercase text-slate-500 bg-slate-50 dark:bg-zinc-800 p-1 px-2 rounded-md tracking-wider border border-slate-200/50 dark:border-white/5">
                          {log.platform}
                        </span>
                        
                        <span className="text-xs text-slate-700 dark:text-zinc-200">
                          Incoming by <strong className="font-black text-slate-900 dark:text-white">@{log.commenterName}</strong>
                        </span>
                      </div>

                      <div className="flex items-center space-x-3 text-[10px] text-slate-400 font-mono">
                        <span>{log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : 'Just Now'}</span>
                        
                        {log.status === 'success' && (
                          <span className="inline-flex items-center space-x-1 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-lg font-bold border border-emerald-200/50 dark:border-emerald-900/30">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Replied</span>
                          </span>
                        )}

                        {log.status === 'pending' && log.scheduledAt && (
                          <CountdownTimer targetTime={log.scheduledAt} />
                        )}

                        {log.status === 'processing' && (
                          <span className="inline-flex items-center space-x-1 text-violet-605 bg-violet-50/55 dark:bg-violet-950/20 px-2 py-0.5 rounded-lg font-bold border border-violet-200/30 animate-pulse">
                            <RefreshCw className="w-3 h-3 animate-spin text-violet-500" />
                            <span>Posting...</span>
                          </span>
                        )}

                        {log.status === 'failed' && (
                          <span className="inline-flex items-center space-x-1 text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-2 py-0.5 rounded-lg font-bold border border-rose-200/40" title={log.errorMessage || 'Network rejection error'}>
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                            <span>Failed</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1 bg-slate-50/50 dark:bg-zinc-950/30 p-3 rounded-xl border border-slate-100 dark:border-white/2">
                        <span className="text-[9px] uppercase font-bold text-slate-450 tracking-wider font-mono block">Comment Message</span>
                        <p className="text-xs text-slate-700 dark:text-zinc-350 italic">
                          "{log.commentText}"
                        </p>
                        
                        {log.matchedKeywords && log.matchedKeywords.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {log.matchedKeywords.map(kw => (
                              <span key={kw} className="text-[9px] px-1.5 py-0.2 bg-violet-50 dark:bg-violet-950/20 text-violet-700 dark:text-violet-300 rounded font-semibold font-mono border border-violet-100/30">
                                Keyword matched: {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 bg-violet-50/10 dark:bg-[#0c0a15] p-3 rounded-xl border border-violet-100/30 dark:border-violet-900/10 relative">
                        <span className="text-[9px] uppercase font-bold text-violet-500 tracking-wider font-mono block">Draft Response Guidance</span>
                        <p className="text-xs text-violet-950 dark:text-violet-300 font-medium">
                          "{log.replyText}"
                        </p>
                        
                        {log.errorMessage && (
                          <p className="text-[10px] text-rose-505 dark:text-rose-400 font-mono font-bold bg-rose-50/50 dark:bg-rose-950/10 p-1.5 rounded-lg">
                            Exception: {log.errorMessage}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Operational Actions */}
                    <div className="flex items-center justify-end space-x-2 border-t border-slate-100 dark:border-white/5 pt-3">
                      {log.status === 'success' && log.replyUrl && (
                        <a 
                          href={log.replyUrl} 
                          target="_blank" 
                          referrerPolicy="no-referrer"
                          rel="noopener noreferrer"
                          className="p-1 px-3.5 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 rounded-xl text-[11px] font-extrabold text-slate-700 dark:text-zinc-200 transition flex items-center space-x-1 border border-slate-200/50 dark:border-white/5 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3 text-violet-500" />
                          <span>View Live Post / Reply</span>
                        </a>
                      )}

                      {(log.status === 'failed' || log.status === 'pending') && (
                        <button
                          onClick={() => handleManualRetry(log.id)}
                          className="p-1 px-3.5 bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/20 text-violet-700 dark:text-violet-350 rounded-xl text-[11px] font-black transition flex items-center space-x-1 cursor-pointer border border-violet-200/40"
                          title="Execute now immediately without delays"
                        >
                          <PlayCircle className="w-3.5 h-3.5 text-violet-600" />
                          <span>Reply Now (Bypass)</span>
                        </button>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: SETTINGS CONTROL HUB */}
        {activeTab === 'settings' && (
          <motion.div
            key="settings-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="bg-white dark:bg-[#0c0c0f] border border-slate-205 dark:border-white/5 rounded-2xl p-6 space-y-6">
              
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Auto Comment Dispatcher Controls</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  Enforce posting limits and filter unwanted triggers globally across all rule modules.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-100 dark:border-white/4 pt-5">
                
                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                    Hourly Reply velocity Cap
                  </label>
                  <p className="text-[10px] text-slate-450 leading-relaxed max-w-sm">
                    Prevent account suspensions from high-frequency triggers. Disregard scans if user hourly posting volume surpasses this limit.
                  </p>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={settings.maxRepliesPerHour}
                      onChange={(e) => {
                        const nextSettings = { ...settings, maxRepliesPerHour: Math.max(1, parseInt(e.target.value, 10) || 1) };
                        setSettings(nextSettings);
                        handleSaveSettings(nextSettings);
                      }}
                      className="p-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-800 dark:text-white font-bold w-32 font-mono"
                    />
                    <span className="text-[11px] text-slate-500">Replies per hour / maximum</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                    Preferred AI Gemini Model
                  </label>
                  <p className="text-[10px] text-slate-450 leading-relaxed max-w-sm">
                    Select the preferred Gemini AI brain configuration. The modern <strong className="font-bold">gemini-3.5-flash</strong> offers near-instant replies with optimal structure.
                  </p>
                  <select
                    value={settings.aiModel}
                    onChange={(e) => {
                      const nextSettings = { ...settings, aiModel: e.target.value };
                      setSettings(nextSettings);
                      handleSaveSettings(nextSettings);
                    }}
                    className="p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none text-slate-805 dark:text-white font-semibold cursor-pointer"
                  >
                    <option value="gemini-3.5-flash">gemini-3.5-flash (Fast & Accurate - Recommended)</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro (Intense Reasoning)</option>
                  </select>
                </div>

                <div className="space-y-2 border-t border-slate-100 dark:border-white/4 pt-4 md:col-span-2">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-250 dark:border-white/10 bg-slate-50/20">
                    <div className="space-y-0.5 select-none pr-3">
                      <span className="text-xs font-bold text-slate-850 dark:text-zinc-200">Reply to Channel's Own Comments</span>
                      <p className="text-[10px] text-slate-450 leading-relaxed max-w-lg mt-0.5">
                        Trigger evaluation rules or generate AI responses to messages written by your own Page / Channel. Generally muted to prevent infinity loops.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const nextSettings = { ...settings, replyToOwnComments: !settings.replyToOwnComments };
                        setSettings(nextSettings);
                        handleSaveSettings(nextSettings);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-150 ease-in-out focus:outline-none ${
                        settings.replyToOwnComments ? 'bg-violet-600' : 'bg-slate-200 dark:bg-zinc-800'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white transition duration-150 ease-in-out ${
                          settings.replyToOwnComments ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-slate-100 dark:border-white/4 pt-5 md:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                    Global Brand Exclusion Keywords
                  </label>
                  <p className="text-[10px] text-slate-450 leading-relaxed max-w-2xl">
                    Never auto-reply if the incoming message contains any of the specified words. Type a word (like "spam", "abuse", "refund") and hit Enter or click Add.
                  </p>
                  
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="Type word (e.g. spam) & click Add..."
                      value={excludeKeywordInput}
                      onChange={(e) => setExcludeKeywordInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddExcludeWord();
                        }
                      }}
                      className="flex-1 p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none text-slate-800 dark:text-white placeholder-slate-400 max-w-sm font-medium"
                    />
                    <button
                      onClick={handleAddExcludeWord}
                      className="px-4 py-2 bg-slate-150 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Filter</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-50/50 dark:bg-[#070709] border border-slate-200 dark:border-white/2 min-h-12 w-full mt-2">
                    {settings.excludeKeywords.length === 0 ? (
                      <span className="text-[10px] text-slate-450 dark:text-zinc-500 italic m-auto">
                        No global filters applied. Auto replies are processed strictly on active rules matching.
                      </span>
                    ) : (
                      settings.excludeKeywords.map(word => (
                        <span 
                          key={word}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-350 rounded-lg text-xs font-bold font-mono border border-rose-100 dark:border-rose-900/30"
                        >
                          <span>{word}</span>
                          <button
                            onClick={() => handleRemoveExcludeWord(word)}
                            className="p-0.5 rounded-full hover:bg-rose-100/55 text-rose-450 hover:text-rose-700 cursor-pointer transition shrink-0"
                            title={`Delete exclude word filter: ${word}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

              </div>

            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* 5. CREATE OR EDIT MODAL DOCK DIALOG */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs cursor-pointer"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#0c0c0e] rounded-3xl border border-slate-200 dark:border-white/5 shadow-2xl p-6 flex flex-col max-h-[90vh] overflow-hidden"
            >
              
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/5 shrink-0">
                <div>
                  <h3 className="font-display font-black text-base text-slate-900 dark:text-white">
                    {editingRule ? 'Edit Auto-Reply Rule' : 'Create Auto-Reply Rule'}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Define custom match triggers and draft-authoring templates.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 px-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-650 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveRule} className="space-y-4 pt-4 overflow-y-auto pr-1 flex-1 pb-2">
                
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                    Rule Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sales Inquiries, Bug Support, Hello Greeting..."
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-800 dark:text-white font-semibold"
                  />
                </div>

                {/* Grid for Delay minutes and Max retries */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                      Queue Delay Timer (Min)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={60}
                      value={ruleReplyDelayMinutes}
                      onChange={(e) => setRuleReplyDelayMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-800 dark:text-white font-bold font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                      Max Posting Retries
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={10}
                      value={ruleMaxRetries}
                      onChange={(e) => setRuleMaxRetries(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-800 dark:text-white font-bold font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                    Target Platforms <span className="text-[9px] text-rose-500 font-bold lowercase normal-case italic">(excludes TikTok)</span>
                  </label>
                  <div className="flex items-center space-x-3 bg-slate-50/50 dark:bg-[#070709] p-3 rounded-xl border border-slate-155 dark:border-white/2">
                    <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rulePlatforms.includes('facebook')}
                        onChange={(e) => {
                          if (e.target.checked) setRulePlatforms([...rulePlatforms, 'facebook']);
                          else setRulePlatforms(rulePlatforms.filter(p => p !== 'facebook'));
                        }}
                        className="rounded border-slate-200 dark:border-white/10 text-violet-605 focus:ring-violet-550/20"
                      />
                      <span>Facebook</span>
                    </label>

                    <label className="flex items-center space-x-2 text-xs font-bold text-slate-705 dark:text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rulePlatforms.includes('instagram')}
                        onChange={(e) => {
                          if (e.target.checked) setRulePlatforms([...rulePlatforms, 'instagram']);
                          else setRulePlatforms(rulePlatforms.filter(p => p !== 'instagram'));
                        }}
                        className="rounded border-slate-205 dark:border-white/10 text-violet-605 focus:ring-violet-550/20"
                      />
                      <span>Instagram</span>
                    </label>

                    <label className="flex items-center space-x-2 text-xs font-bold text-slate-705 dark:text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rulePlatforms.includes('youtube')}
                        onChange={(e) => {
                          if (e.target.checked) setRulePlatforms([...rulePlatforms, 'youtube']);
                          else setRulePlatforms(rulePlatforms.filter(p => p !== 'youtube'));
                        }}
                        className="rounded border-slate-205 dark:border-white/10 text-violet-605 focus:ring-violet-550/20"
                      />
                      <span>YouTube</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                    Target Channel / Profile
                  </label>
                  <p className="text-[9px] text-slate-400 leading-normal mb-1">
                    Apply trigger to all accounts on target platform, or lock down to a specific connected profile.
                  </p>
                  <select
                    value={ruleAccountIds[0] || 'all'}
                    onChange={(e) => setRuleAccountIds([e.target.value])}
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none text-slate-800 dark:text-white font-semibold cursor-pointer select-none"
                  >
                    <option value="all">Publish Check Across ALL Active Accounts (Recommended)</option>
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        @{acc.accountName || acc.username} ({acc.platform})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                    Trigger Keywords
                  </label>
                  <p className="text-[9px] text-slate-400 leading-normal">
                    Matches case-insensitively. Supports whole phrase check boundaries. Press Enter or click Add after typing.
                  </p>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="Type keyword & hit Enter..."
                      value={newKeywordInput}
                      onChange={(e) => setNewKeywordInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddRuleKeyword();
                        }
                      }}
                      className="flex-1 p-2.5 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none text-slate-800 dark:text-white placeholder-slate-400 font-semibold"
                    />
                    <button
                      type="button"
                      onClick={handleAddRuleKeyword}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-50/50 dark:bg-[#070709] border border-slate-150 dark:border-white/2 min-h-12 w-full mt-2">
                    {rulesKeywords.length === 0 ? (
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 italic m-auto">
                        Add keywords that trigger this automatic reply blueprint rule.
                      </span>
                    ) : (
                      rulesKeywords.map(kw => (
                        <span 
                          key={kw}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 bg-violet-50 dark:bg-violet-950/20 text-violet-750 dark:text-violet-350 rounded-lg text-xs font-bold font-mono border border-violet-100 dark:border-violet-900/30"
                        >
                          <span>{kw}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveRuleKeyword(kw)}
                            className="p-0.5 rounded-full hover:bg-violet-100/50 text-violet-400 hover:text-violet-750 cursor-pointer transition shrink-0 font-bold"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                      Reply Template Blueprint / AI Prompt
                    </label>
                    <span className="text-[9px] text-amber-500 bg-amber-50 dark:bg-amber-955/20 px-1.5 py-0.2 rounded font-extrabold flex items-center gap-0.5 border border-amber-200 dark:border-amber-900/10">
                      <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                      Enhanced by AI
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 leading-normal">
                    Write instructions or static texts. You can use global template parameters like <strong className="font-semibold text-slate-800 dark:text-zinc-200">{`{commenter}`}</strong> and <strong className="font-semibold text-slate-800 dark:text-zinc-200">{`{brand}`}</strong> which resolve instantly before dispatching.
                  </p>
                  
                  <textarea
                    required
                    rows={4}
                    value={ruleTemplate}
                    onChange={(e) => setRuleTemplate(e.target.value)}
                    placeholder="e.g. Hi {commenter}! Welcome to our company. Please send us a direct message on Facebook with your email and someone from customer service will reach out immediately! ✨"
                    className="w-full p-3 text-xs bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-800 dark:text-white font-medium placeholder-slate-400"
                  />
                </div>

              </form>

              <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-4 flex items-center justify-end space-x-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-205 dark:border-white/10 text-slate-650 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-900 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveRule}
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-violet-600 disabled:opacity-50 text-white font-black text-xs hover:bg-violet-700 hover:shadow-lg transition cursor-pointer flex items-center space-x-1.5"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Blueprint</span>
                  )}
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
