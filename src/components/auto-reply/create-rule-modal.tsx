import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Sparkles, MessageSquare, Tag, Globe, Sliders } from 'lucide-react';
import { SocialAccount } from '../../types';

interface CreateRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (rule: {
    accountId: string;
    triggerType: 'keyword' | 'any';
    keywords: string[];
    useAI: boolean;
    staticResponse: string;
    isActive: boolean;
  }) => void;
  accounts: SocialAccount[];
}

export default function CreateRuleModal({ isOpen, onClose, onSave, accounts }: CreateRuleModalProps) {
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id || '');
  const [triggerType, setTriggerType] = useState<'keyword' | 'any'>('keyword');
  const [keywordInput, setKeywordInput] = useState('');
  const [keywords, setKeywords] = useState<string[]>(['pricing', 'demo']);
  const [useAI, setUseAI] = useState(true);
  const [staticResponse, setStaticResponse] = useState('Thank you for your comment! We will get back to you shortly.');

  const handleAddKeyword = () => {
    const trimmed = keywordInput.trim().toLowerCase();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setKeywordInput('');
    }
  };

  const handleRemoveKeyword = (keywordToRemove: string) => {
    setKeywords(keywords.filter((kw) => kw !== keywordToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      accountId: selectedAccountId,
      triggerType,
      keywords: triggerType === 'keyword' ? keywords : [],
      useAI,
      staticResponse: useAI ? '' : staticResponse,
      isActive: true,
    });
    // Reset defaults
    setKeywords(['pricing', 'demo']);
    setKeywordInput('');
    setUseAI(true);
    onClose();
  };

  // Find selected account details
  const currentAccount = accounts.find((a) => a.id === selectedAccountId);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 pointer-events-auto"
            id="create-rule-modal-backdrop"
          />

          {/* Modal Wrapper */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none select-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="w-full max-w-lg bg-white dark:bg-[#0c0c0e] rounded-3xl border border-slate-200 dark:border-white/5 shadow-2xl p-6 relative overflow-hidden pointer-events-auto flex flex-col max-h-[90vh]"
              id="create-rule-modal-content"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/5 shrink-0">
                <div>
                  <h3 className="font-display font-black text-lg text-slate-900 dark:text-white" id="create-rule-modal-title">
                    Create Auto-Reply Rule
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    Configure trigger logic and custom response pathways.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 transition cursor-pointer"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 pt-5 overflow-y-auto pr-1 flex-1">
                {/* 1. Account Selector dropdown */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                    Social Account
                  </label>
                  <div className="relative">
                    <select
                      value={selectedAccountId}
                      onChange={(e) => setSelectedAccountId(e.target.value)}
                      className="w-full p-3 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20 text-slate-800 dark:text-white cursor-pointer appearance-none pr-10 font-medium"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          @{acc.username} ({acc.platform})
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-zinc-500">
                      <Globe className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* 2. Trigger Type Toggle (Keyword Match / Any Comment) */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                    Trigger Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTriggerType('keyword')}
                      className={`py-3 px-4 rounded-xl text-xs font-bold font-sans border transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                        triggerType === 'keyword'
                          ? 'bg-violet-550 border-violet-550 text-white dark:bg-violet-600 dark:border-violet-600 shadow-md shadow-violet-500/10'
                          : 'bg-slate-50 dark:bg-zinc-900/30 border-slate-200 dark:border-white/5 text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      <Tag className="w-4 h-4" />
                      <span>Keyword Match</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTriggerType('any')}
                      className={`py-3 px-4 rounded-xl text-xs font-bold font-sans border transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                        triggerType === 'any'
                          ? 'bg-violet-550 border-violet-550 text-white dark:bg-violet-600 dark:border-violet-600 shadow-md shadow-violet-500/10'
                          : 'bg-slate-50 dark:bg-zinc-900/30 border-slate-200 dark:border-white/5 text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Any Comment</span>
                    </button>
                  </div>
                </div>

                {/* 3. Keywords chips (active if Keyword Match trigger selected) */}
                {triggerType === 'keyword' && (
                  <div className="space-y-2.5 enter-trigger-transition">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                      Keywords
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={keywordInput}
                        onChange={(e) => setKeywordInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddKeyword();
                          }
                        }}
                        placeholder="Type keyword and press Enter..."
                        className="flex-1 p-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-850 dark:text-white font-medium"
                      />
                      <button
                        type="button"
                        onClick={handleAddKeyword}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-bold transition cursor-pointer flex items-center space-x-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>

                    {/* Chips Display */}
                    <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-150 dark:border-white/2 min-h-12">
                      {keywords.length === 0 ? (
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium italic m-auto">
                          No keywords created. It will trigger on any matching signal.
                        </span>
                      ) : (
                        keywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 rounded-lg text-xs font-bold font-mono border border-violet-100 dark:border-violet-900/40"
                          >
                            <span>{kw}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveKeyword(kw)}
                              className="text-violet-400 hover:text-violet-650 rounded-full hover:bg-violet-100 dark:hover:bg-violet-900 p-0.5 line-none transition shrink-0 cursor-pointer"
                              title={`Remove "${kw}"`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 4. Use Gemini AI Toggle Switch */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-950/15 dark:to-indigo-950/15 border border-violet-100/50 dark:border-violet-900/25 flex items-center justify-between">
                  <div className="flex items-start space-x-3 pr-2 select-none">
                    <div className="p-2.5 bg-violet-600 text-white rounded-xl shadow-md shrink-0">
                      <Sparkles className="w-4 h-4 animate-pulse" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">
                        Use Gemini AI Autopilot
                      </span>
                      <p className="text-[10px] text-slate-400 mt-1 leading-normal max-w-sm">
                        Instantly evaluate incoming comments with LLM context to compose specialized, helpful responses.
                      </p>
                    </div>
                  </div>
                  {/* Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => setUseAI(!useAI)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      useAI ? 'bg-violet-600' : 'bg-slate-205 dark:bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        useAI ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 5. Static Reply Template textarea */}
                {!useAI && (
                  <div className="space-y-1.5 enter-trigger-transition">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                      Static Reply Template
                    </label>
                    <textarea
                      value={staticResponse}
                      onChange={(e) => setStaticResponse(e.target.value)}
                      placeholder="e.g. Thanks for the comment! We'll look into this immediately."
                      rows={3}
                      className="w-full p-3 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-850 dark:text-white font-medium placeholder-slate-400"
                    />
                  </div>
                )}
              </form>

              {/* Form Actions Footer */}
              <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-4 flex items-center justify-end space-x-3 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-900 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-5 py-2.5 rounded-xl bg-violet-600 text-white font-black text-xs hover:bg-violet-750 hover:shadow-lg transition cursor-pointer"
                >
                  Save Rule
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
