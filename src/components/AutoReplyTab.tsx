/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  MessageSquare, 
  Plus, 
  Trash2, 
  Send,
  Cpu,
  RefreshCw,
  Search,
  Twitter,
  Linkedin,
  Instagram,
  CheckCircle,
  HelpCircle,
  Smile,
  Zap
} from 'lucide-react';
import { CommentItem, AutoReplyRule } from '../types';

interface AutoReplyTabProps {
  comments: CommentItem[];
  onReplyComment: (commentId: string, replyText: string) => void;
  onIgnoreComment: (commentId: string) => void;
}

export default function AutoReplyTab({ comments, onReplyComment, onIgnoreComment }: AutoReplyTabProps) {
  const [activeTab, setActiveTab] = useState<'inbox' | 'rules'>('inbox');
  
  // Custom Rules State
  const [rules, setRules] = useState<AutoReplyRule[]>([
    { id: '1', keyword: 'pricing', response: 'Hi! Our plans start at $0 for creators and $29 for the full premium pilot suite. You can find more detail at socialcopilot.ai/pricing!', isActive: true, platform: 'linkedin' },
    { id: '2', keyword: 'demo', response: 'Hey! Check out our workspace demo at socialcopilot.ai/video-demo. We show you the entire composer in action!', isActive: true, platform: 'twitter' },
    { id: '3', keyword: 'code', response: 'Our code is fully type-safe React and Tailwind! Let us know if you have specific architectural questions.', isActive: false, platform: 'twitter' }
  ]);
  const [newKeyword, setNewKeyword] = useState('');
  const [newResponse, setNewResponse] = useState('');
  const [rulePlatform, setRulePlatform] = useState('linkedin');

  // Active suggesting comment ID
  const [suggestingCommentId, setSuggestingCommentId] = useState<string | null>(null);
  const [draftReplyText, setDraftReplyText] = useState('');
  const [activeAISimplify, setActiveAISimplify] = useState<string | null>(null);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim() || !newResponse.trim()) return;

    const added: AutoReplyRule = {
      id: Math.random().toString(),
      keyword: newKeyword.trim().toLowerCase(),
      response: newResponse.trim(),
      isActive: true,
      platform: rulePlatform
    };

    setRules([added, ...rules]);
    setNewKeyword('');
    setNewResponse('');
  };

  const handleToggleRule = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r));
  };

  const handleDeleteRule = (id: string) => {
    setRules(rules.filter(r => r.id !== id));
  };

  // Generate dynamic smart draft based on chosen vibe
  const handleGenerateAIDraft = (comment: CommentItem, vibe: 'enthusiastic' | 'professional' | 'humorous') => {
    setSuggestingCommentId(comment.id);
    setActiveAISimplify(vibe);

    setTimeout(() => {
      let draft = '';
      if (vibe === 'enthusiastic') {
        draft = `Hi ${comment.authorName}! Wow, thanks for calling this out! 🚀 We built Co-pilot to solve exactly this type of social media manual bloat. Thrilled to have you following along! ✨`;
      } else if (vibe === 'professional') {
        draft = `Hello ${comment.authorName}. We appreciate your insight. Striking the balance between scheduled operations and high-converting engagement remains our primary goal. Feel free to connect directly for custom enterprise queries.`;
      } else if (vibe === 'humorous') {
        draft = `Haha ${comment.authorName}, love this! 😂 Our servers literally had code-sweats trying to keep up. Fortunately, the AI handles the coffee runs now. Cheers for the support!`;
      }
      setDraftReplyText(draft);
      setActiveAISimplify(null);
    }, 700);
  };

  const handleSaveReply = (id: string) => {
    if (!draftReplyText.trim()) return;
    onReplyComment(id, draftReplyText);
    setSuggestingCommentId(null);
    setDraftReplyText('');
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Tab Switch header */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('inbox')}
          id="autoreply-nav-inbox"
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${activeTab === 'inbox' ? 'border-violet-500 text-violet-600 dark:text-violet-400 font-extrabold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Co-pilot Inbox Queue ({comments.filter(c => c.status === 'pending').length})
        </button>
        <button
          onClick={() => setActiveTab('rules')}
          id="autoreply-nav-rules"
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${activeTab === 'rules' ? 'border-violet-500 text-violet-600 dark:text-violet-400 font-extrabold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Instant Keyword Rules ({rules.length})
        </button>
      </div>

      {activeTab === 'inbox' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main List of Comments (8 Cols) */}
          <div className="lg:col-span-8 space-y-4" id="autoreply-comments-list-container">
            {comments.length === 0 ? (
              <div className="p-12 text-center text-slate-400 glass-card border border-slate-250 dark:border-white/5 rounded-2xl shadow-sm">
                <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <span className="block text-xs font-bold">Inbox is completely clear!</span>
                <p className="text-[10px] text-slate-450">We've handled replies to all recent account triggers across linked networks.</p>
              </div>
            ) : (
              comments.map((comment) => (
                <div 
                  key={comment.id}
                  className={`p-5 rounded-2xl glass-card border shadow-sm transition-all ${comment.status === 'replied' ? 'border-slate-150/40 dark:border-white/5 opacity-92' : 'border-slate-200/50 dark:border-white/10'}`}
                  id={`comment-card-${comment.id}`}
                >
                  {/* Top line with comment author profile */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3.5">
                      <img 
                        src={comment.authorAvatar} 
                        alt={comment.authorName} 
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full bg-slate-100 border border-slate-150 shadow-sm" 
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                          <span>{comment.authorName}</span>
                          <span className="text-[9px] text-slate-450 font-normal font-mono">• {comment.timestamp}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center space-x-1">
                          <span>commented on your</span>
                          <span className="font-semibold text-slate-650 truncate max-w-[150px]">"{comment.postContent}"</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span className="p-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-150 text-slate-400">
                        {comment.platform === 'twitter' && <Twitter className="w-3.5 h-3.5 text-sky-400" />}
                        {comment.platform === 'linkedin' && <Linkedin className="w-3.5 h-3.5 text-blue-500" />}
                        {comment.platform === 'instagram' && <Instagram className="w-3.5 h-3.5 text-pink-500" />}
                      </span>
                    </div>
                  </div>

                  {/* Comment context body */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl mb-4 text-xs italic text-slate-700 dark:text-slate-350 leading-relaxed font-sans">
                    "{comment.commentContent}"
                  </div>

                  {/* Reply Status or Composer Section */}
                  {comment.status === 'replied' ? (
                    <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl flex items-start space-x-3 text-xs animate-fade-in">
                      <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-emerald-800 dark:text-emerald-400">Replied with Co-pilot suggest:</span>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-sans mt-1 leading-normal">
                          "{comment.actualReply}"
                        </p>
                      </div>
                    </div>
                  ) : comment.status === 'ignored' ? (
                    <div className="p-2.5 bg-slate-100 text-slate-500 dark:bg-slate-950 rounded-xl text-[10px] uppercase font-bold tracking-wider">
                      Dismissed comment thread
                    </div>
                  ) : (
                    <div>
                      {/* Suggest Action Hub */}
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-violet-50/20 dark:bg-violet-950/20 p-3.5 border border-violet-100/50 dark:border-violet-900/30 rounded-xl">
                        <div className="flex items-center space-x-2 text-violet-700 dark:text-violet-400 text-xs font-bold leading-none">
                          <Cpu className="w-4 h-4 text-violet-500" />
                          <span>AI Smart suggest:</span>
                        </div>

                        <div className="flex items-center space-x-1.5 flex-wrap">
                          <button
                            onClick={() => handleGenerateAIDraft(comment, 'enthusiastic')}
                            id={`ai-vibe-enthusiastic-${comment.id}`}
                            className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-violet-50 text-violet-700 dark:text-violet-300 border border-violet-100 border-none hover:shadow-xs transition cursor-pointer"
                          >
                            🚀 Enthusiastic
                          </button>
                          <button
                            onClick={() => handleGenerateAIDraft(comment, 'professional')}
                            className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-violet-50 text-violet-700 dark:text-violet-300 border border-violet-100 border-none hover:shadow-xs transition cursor-pointer"
                          >
                            👔 Professional
                          </button>
                          <button
                            onClick={() => handleGenerateAIDraft(comment, 'humorous')}
                            className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-violet-50 text-violet-700 dark:text-violet-300 border border-violet-100 border-none hover:shadow-xs transition cursor-pointer"
                          >
                            😂 Sarcastic / Humorous
                          </button>
                        </div>
                      </div>

                      {/* Display suggested editor when populated */}
                      {suggestingCommentId === comment.id && (
                        <div className="mt-4 space-y-3.5 p-4 border border-violet-200/50 dark:border-violet-800/40 rounded-xl bg-violet-50/5 dark:bg-violet-950/5 animate-fade-in">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-widest">Selected Draft Editor</span>
                            {activeAISimplify && (
                              <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                                <RefreshCw className="w-3 h-3 animate-spin mr-1" /> Generating...
                              </span>
                            )}
                          </div>
                          <textarea 
                            value={draftReplyText}
                            onChange={(e) => setDraftReplyText(e.target.value)}
                            rows={3}
                            className="w-full p-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-violet-500/50 rounded-xl outline-none transition dark:text-white"
                          />
                          <div className="flex items-center justify-between">
                            <button
                              onClick={() => { setSuggestingCommentId(null); setDraftReplyText(''); }}
                              className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition"
                            >
                              Discard
                            </button>
                            <button
                              onClick={() => handleSaveReply(comment.id)}
                              id={`send-reply-comment-btn-${comment.id}`}
                              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white rounded-xl text-[10.5px] font-bold shadow transition flex items-center space-x-1 hover:shadow-violet-500/10 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Authorize Reply</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Bottom action items if AI sug-box not active */}
                      {suggestingCommentId !== comment.id && (
                        <div className="flex items-center justify-end space-x-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-900/60">
                          <button
                            onClick={() => onIgnoreComment(comment.id)}
                            className="px-4 py-1.5 text-[10px] font-semibold text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-950 rounded-lg transition"
                          >
                            Ignore Thread
                          </button>
                          <button
                            onClick={() => { setSuggestingCommentId(comment.id); setDraftReplyText(comment.suggestedReply || ''); }}
                            id={`custom-reply-comment-btn-${comment.id}`}
                            className="px-4 py-1.5 text-[10px] font-bold border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-950 transition cursor-pointer"
                          >
                            Custom Draft
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Sidebar Insights Widget (4 Cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-5 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm">
              <h3 className="font-display font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider mb-4">
                Smart Reply Stats
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Auto-Rules Triggered</span>
                  <span className="text-xs font-bold font-mono">14 threads</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Active Copilot Suggestions</span>
                  <span className="text-xs font-bold font-mono">3 suggestions</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Mean response cycle</span>
                  <span className="text-xs font-bold font-mono text-emerald-500">4.5 min</span>
                </div>
                <hr className="border-slate-100 dark:border-slate-800" />
                <div className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 text-[10.5px] leading-relaxed flex items-start space-x-2">
                  <Zap className="w-4 h-4 flex-shrink-0 text-indigo-500 mt-0.5 animate-pulse" />
                  <span>AI Copilot auto-rules scan connected accounts to identify high-relevance intent signals instantly.</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      ) : (
        /* INSTANT AUTO-REPLY RULES TAB */
        <div className="glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm" id="autoreply-rules-setting-panel">
          <div className="max-w-xl mb-8">
            <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white mb-2">Automated Keyword Dispatcher</h3>
            <p className="text-xs text-slate-500 leading-normal mb-5">
              Configure system triggers. When an incoming comment contains specific keywords, Social Copilot can instantly issue preset drafts or autopublish replies to save labor hours.
            </p>

            <form onSubmit={handleAddRule} className="space-y-3.5 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-900">
              <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-widest mb-1.5 block">Create New Response Rule</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Trigger keyword</label>
                  <input 
                    type="text" 
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="e.g. price" 
                    id="rule-new-keyword-input"
                    className="w-full p-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Network</label>
                  <select
                    value={rulePlatform}
                    onChange={(e) => setRulePlatform(e.target.value)}
                    className="w-full p-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none rounded-xl dark:text-white cursor-pointer"
                  >
                    <option value="linkedin">LinkedIn Account</option>
                    <option value="twitter">Twitter / X</option>
                    <option value="instagram">Instagram Direct</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">Automated dispatch response text</label>
                <textarea 
                  value={newResponse}
                  onChange={(e) => setNewResponse(e.target.value)}
                  placeholder="Type automated reply comment..." 
                  rows={2}
                  id="rule-new-response-textarea"
                  className="w-full p-3 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none rounded-xl dark:text-white"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={!newKeyword.trim() || !newResponse.trim()}
                  id="add-rule-btn-submit"
                  className="px-4 py-2 bg-violet-600 text-white rounded-xl text-xs font-bold shadow hover:bg-violet-700 transition cursor-pointer disabled:opacity-50"
                >
                  Create Rule
                </button>
              </div>
            </form>
          </div>

          {/* List of rules */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 block">Active Rules Registry</span>
            <div className="space-y-3">
              {rules.map((rule) => (
                <div key={rule.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-150 dark:border-slate-850 bg-slate-50/20 dark:bg-slate-950/20">
                  <div className="space-y-1 pr-4 max-w-xl">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-extrabold font-mono bg-violet-100 dark:bg-violet-950/60 text-violet-750 dark:text-violet-400 px-2 py-0.5 rounded">
                        keyword: {rule.keyword}
                      </span>
                      <span className="p-0.5 rounded bg-white dark:bg-slate-900 border text-slate-400">
                        {rule.platform === 'twitter' && <Twitter className="w-3.5 h-3.5 text-sky-400" />}
                        {rule.platform === 'linkedin' && <Linkedin className="w-3.5 h-3.5 text-blue-500" />}
                        {rule.platform === 'instagram' && <Instagram className="w-3.5 h-3.5 text-pink-500" />}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-normal font-sans">
                      "{rule.response}"
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 self-end sm:self-center mt-3 sm:mt-0">
                    <button 
                      onClick={() => handleToggleRule(rule.id)}
                      className={`px-3 py-1 text-[10px] font-bold rounded-lg cursor-pointer ${rule.isActive ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-slate-100 text-slate-400'}`}
                    >
                      {rule.isActive ? 'Active' : 'Disabled'}
                    </button>
                    
                    <button 
                      onClick={() => handleDeleteRule(rule.id)}
                      className="p-1 rounded text-slate-400 hover:text-red-650 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
