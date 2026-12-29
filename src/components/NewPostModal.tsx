/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Sparkles, 
  Clock, 
  Image as ImageIcon, 
  Send,
  Linkedin, 
  Twitter, 
  Instagram, 
  Check, 
  RefreshCw,
  Cpu,
  User
} from 'lucide-react';
import { Post } from '../types';

interface NewPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePost: (post: Omit<Post, 'id'>) => void;
  initialDate?: string;
}

export default function NewPostModal({ isOpen, onClose, onSavePost, initialDate }: NewPostModalProps) {
  const [content, setContent] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<('twitter' | 'linkedin' | 'instagram')[]>(['twitter', 'linkedin']);
  const [scheduledDate, setScheduledDate] = useState(initialDate || new Date().toISOString().split('T')[0]);
  const [scheduledTime, setScheduledTime] = useState('14:00');
  const [status, setStatus] = useState<'published' | 'scheduled' | 'draft'>('scheduled');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);

  // AI copy helper outputs for different tones
  const tonePresets = [
    { name: 'Viral Buzz', prompt: 'Make it high energy, with hooks and emojis.' },
    { name: 'Professional', prompt: 'Make it structured, articulate, and authoritative.' },
    { name: 'Inspiring', prompt: 'Make it motivational, storyteller-esque, and uplifting.' },
    { name: 'Casual Friend', prompt: 'Make it friendly, brief, and authentic.' }
  ];

  const togglePlatform = (platform: 'twitter' | 'linkedin' | 'instagram') => {
    if (selectedPlatforms.includes(platform)) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter(p => p !== platform));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, platform]);
    }
  };

  const handleAISpamRefine = (tone: string) => {
    if (!content.trim()) return;
    setIsGenerating(true);

    // Simulate AI generation output based on current text and chosen tone
    setTimeout(() => {
      let refined = content;
      if (tone === 'Viral Buzz') {
        refined = `🚨 MASSIVE REVEAL: ${content.replace(/[.!?]/g, '!')} 🔥\n\nThis single strategy changes absolutely EVERYTHING. Here is why you cannot afford to wait anymore 🧵👇\n\n#Growth #Success #Innovation`;
      } else if (tone === 'Professional') {
        refined = `Unlocking professional performance requires structured execution. \n\nKey takeaways regarding: ${content}.\n\nReviewing these dynamics yields significant compounding gains over a fiscal cycle. What strategies is your organization deploying today?`;
      } else if (tone === 'Inspiring') {
        refined = `A year ago, I was struggling to understand the core metrics of scale. \n\nThen, everything changed when we realized: ${content.toLowerCase()}.\n\nDon't let temporary roadblocks halt your trajectory. Keep building. ✨`;
      } else if (tone === 'Casual Friend') {
        refined = `Quick thought: ${content.charAt(0).toLowerCase() + content.slice(1)}.\n\nHonestly, keeping things simple is always the biggest hack. What do you think about this? 🙌`;
      }
      setContent(refined);
      setIsGenerating(false);
    }, 900);
  };

  const handleMediaAttach = (url: string) => {
    setSelectedMedia(url === selectedMedia ? null : url);
  };

  const mockMediaPool = [
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=300&h=200',
    'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=300&h=200',
    'https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?auto=format&fit=crop&q=80&w=300&h=200'
  ];

  const handleSave = () => {
    if (!content.trim()) return;
    onSavePost({
      content,
      platforms: selectedPlatforms,
      status: status,
      scheduledTime: status === 'scheduled' ? `${scheduledDate}T${scheduledTime}:00` : undefined,
      mediaUrl: selectedMedia || undefined
    });
    // Reset defaults
    setContent('');
    setSelectedMedia(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative glass-modal rounded-3xl border border-slate-200/50 dark:border-white/10 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col z-50"
            id="new-post-modal-body"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-150/50 dark:border-white/5 flex items-center justify-between bg-white/20 dark:bg-black/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Compose Copilot Post</h3>
                  <p className="text-[10px] text-slate-500">Draft, optimize, and preview your multi-channel social media posts</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Split Editor / Preview Layout */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
              
              {/* Left Column: Post Composer (60%) */}
              <div className="lg:col-span-7 p-6 border-r border-slate-100 dark:border-slate-800/80 space-y-5">
                {/* Platform Selector */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                    Target Platforms
                  </label>
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => togglePlatform('twitter')}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${selectedPlatforms.includes('twitter') ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900/40 text-sky-600 dark:text-sky-400 shadow-sm' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}
                    >
                      <Twitter className="w-3.5 h-3.5" />
                      <span>Twitter / X</span>
                    </button>
                    <button 
                      onClick={() => togglePlatform('linkedin')}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${selectedPlatforms.includes('linkedin') ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/40 text-blue-600 dark:text-blue-400 shadow-sm' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>LinkedIn</span>
                    </button>
                    <button 
                      onClick={() => togglePlatform('instagram')}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${selectedPlatforms.includes('instagram') ? 'bg-pink-50 dark:bg-pink-950/30 border-pink-200 dark:border-pink-900/40 text-pink-600 dark:text-pink-400 shadow-sm' : 'border-slate-200 dark:border-slate-800 text-slate-500'}`}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>Instagram</span>
                    </button>
                  </div>
                </div>

                {/* Caption input */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Write Content
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">{content.length} characters</span>
                  </div>
                  <textarea 
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Type what's on your mind... Tip: Type a simple draft and let the AI copilot refine it into magnetic posts."
                    id="new-post-modal-textarea"
                    rows={6}
                    className="w-full p-4 rounded-2xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-violet-500/60 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-violet-500/10 outline-none transition-all dark:text-white"
                  />
                </div>

                {/* AI Assistant copywriter refinement triggers */}
                <div className="p-4 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100/50 dark:border-violet-900/40 rounded-2xl">
                  <div className="flex items-center space-x-2 text-violet-700 dark:text-violet-400 mb-2">
                    <Cpu className="w-4 h-4 animate-bounce" />
                    <span className="text-xs font-bold font-display">AI Copilot Refine</span>
                    {isGenerating && <RefreshCw className="w-3 h-3 animate-spin text-violet-500" />}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal mb-3.5">
                    Select a high-performing writing tone. The copilot automatically inserts viral hooks, bullet breakdowns, or corporate authority formats instantly.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {tonePresets.map((tone, idx) => (
                      <button 
                        key={idx}
                        type="button"
                        disabled={!content.trim() || isGenerating}
                        onClick={() => handleAISpamRefine(tone.name)}
                        className="px-2.5 py-1.5 rounded-lg border border-violet-200/40 dark:border-violet-900/40 hover:border-violet-500/50 text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-violet-50 text-violet-700 dark:text-violet-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all"
                      >
                        {tone.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Media assets selection mockup */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">
                    Attach Media Asset (Optional)
                  </label>
                  <div className="grid grid-cols-4 gap-2.5">
                    {mockMediaPool.map((url, i) => (
                      <div 
                        key={i} 
                        onClick={() => handleMediaAttach(url)}
                        className={`aspect-video rounded-xl border-2 overflow-hidden cursor-pointer relative transition-all ${selectedMedia === url ? 'border-violet-500 ring-2 ring-violet-500/20 scale-[0.98]' : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300'}`}
                      >
                        <img src={url} alt={`MockAsset${i}`} className="w-full h-full object-cover" />
                        {selectedMedia === url && (
                          <div className="absolute inset-0 bg-violet-600/20 flex items-center justify-center">
                            <span className="w-5 h-5 rounded-full bg-violet-600 text-white flex items-center justify-center text-[10px] font-bold shadow">
                              ✓
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="aspect-video rounded-xl border border-dashed border-slate-300 dark:border-slate-800 flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer hover:border-slate-400">
                      <ImageIcon className="w-4 h-4 mb-1" />
                      <span className="text-[9px] font-bold">Custom</span>
                    </div>
                  </div>
                </div>

                {/* Post Settings and Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                      Post Strategy
                    </label>
                    <select 
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      id="new-post-modal-strategy-select"
                      className="w-full p-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 outline-none transition cursor-pointer dark:text-white"
                    >
                      <option value="scheduled">Schedule Post</option>
                      <option value="published">Publish Instantly</option>
                      <option value="draft">Save as Draft</option>
                    </select>
                  </div>
                  
                  {status === 'scheduled' && (
                    <div className="grid grid-cols-2 gap-2 animate-fade-in">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                          Date
                        </label>
                        <input 
                          type="date" 
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          className="w-full p-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 outline-none transition dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                          Time
                        </label>
                        <input 
                          type="time" 
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="w-full p-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 outline-none transition dark:text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Multi-Channel Live Native Previews (40%) */}
              <div className="lg:col-span-5 p-6 bg-slate-50/50 dark:bg-slate-950/20 flex flex-col justify-between">
                <div>
                  <h4 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">
                    Live Channel Previews
                  </h4>

                  {/* Twitter Preview Component */}
                  {selectedPlatforms.includes('twitter') && (
                    <div className="mb-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm animate-fade-in">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center">
                            <span className="text-violet-700 text-xs font-bold">RS</span>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center">
                              <span>Ryan Son</span>
                              <span className="w-3 h-3 bg-blue-500 text-white rounded-full flex items-center justify-center text-[7px] ml-1">✓</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">@ryanson_co • now</div>
                          </div>
                        </div>
                        <Twitter className="w-3.5 h-3.5 text-sky-500" />
                      </div>
                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {content || 'Enter text in the editor to preview...'}
                      </p>
                      {selectedMedia && (
                        <div className="mt-3 aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                          <img src={selectedMedia} alt="Attached Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex items-center space-x-6 mt-4 text-[10px] text-slate-400 font-bold border-t border-slate-50 dark:border-slate-800/40 pt-3">
                        <span>💬 0</span>
                        <span>🔁 0</span>
                        <span>❤️ 0</span>
                        <span>📊 0</span>
                      </div>
                    </div>
                  )}

                  {/* LinkedIn Preview Component */}
                  {selectedPlatforms.includes('linkedin') && (
                    <div className="mb-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm animate-fade-in">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden">
                            <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=60&h=60" alt="Avatar" className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">Ryan Son</div>
                            <div className="text-[9px] text-slate-400 font-medium">Founder & CEO @ Social Copilot • 1st</div>
                          </div>
                        </div>
                        <Linkedin className="w-3.5 h-3.5 text-blue-600" />
                      </div>
                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {content || 'Enter text in the editor to preview...'}
                      </p>
                      {selectedMedia && (
                        <div className="mt-3 aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                          <img src={selectedMedia} alt="Attached Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex items-center space-x-3 mt-4 text-[10px] text-slate-400 border-t border-slate-50 dark:border-slate-800/40 pt-3 font-semibold">
                        <span>👍 0 Reactions</span>
                        <span>•</span>
                        <span>💬 0 Comments</span>
                      </div>
                    </div>
                  )}

                  {/* Instagram Preview Component */}
                  {selectedPlatforms.includes('instagram') && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm animate-fade-in">
                      <div className="flex items-center justify-between p-3.5 border-b border-slate-50 dark:border-slate-800/40">
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-yellow-500 via-red-500 to-purple-500 p-[1px]">
                            <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 p-[1px]">
                              <div className="w-full h-full rounded-full bg-slate-200 flex items-center justify-center">
                                <span className="text-[9px] font-bold text-slate-600">RS</span>
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">ryanson_co</span>
                        </div>
                        <Instagram className="w-3.5 h-3.5 text-pink-600" />
                      </div>
                      {selectedMedia ? (
                        <div className="aspect-square w-full bg-slate-100">
                          <img src={selectedMedia} alt="Attached Preview" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="aspect-square w-full bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center text-slate-400">
                          <ImageIcon className="w-8 h-8 mb-2 animate-bounce text-slate-300 dark:text-slate-750" />
                          <span className="text-[10px] font-medium p-6 text-center">Instagram requires an image asset attached before scheduling.</span>
                        </div>
                      )}
                      <div className="p-3.5">
                        <div className="flex items-center space-x-3 text-xs mb-2">
                          <span>❤️</span>
                          <span>💬</span>
                          <span>✈️</span>
                        </div>
                        <p className="text-xs text-slate-800 dark:text-slate-250 leading-relaxed">
                          <span className="font-bold mr-1.5 text-slate-900 dark:text-white">ryanson_co</span>
                          {content || 'Enter caption text...'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-6 mt-6 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
                  <button 
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSave}
                    disabled={!content.trim()}
                    id="new-post-modal-save-btn"
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-md hover:shadow-violet-500/10 transition-all flex items-center space-x-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {status === 'scheduled' ? 'Schedule Core Post' : status === 'published' ? 'Publish Instantly' : 'Save draft'}
                    </span>
                  </button>
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
