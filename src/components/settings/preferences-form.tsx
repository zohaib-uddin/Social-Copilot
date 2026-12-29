import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Sliders, Check, Loader2, Compass, AlertCircle, Smile } from 'lucide-react';

interface PreferencesFormProps {
  initialData?: {
    timezone: string;
    defaultPlatform: string;
    aiTone: 'enthusiastic' | 'casual' | 'professional' | 'humorous';
  };
  onSave?: (data: { timezone: string; defaultPlatform: string; aiTone: string }) => void;
}

export default function PreferencesForm({ initialData, onSave }: PreferencesFormProps) {
  const [formData, setFormData] = useState(
    initialData || {
      timezone: 'UTC',
      defaultPlatform: 'linkedin',
      aiTone: 'enthusiastic' as const,
    }
  );

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const tones = [
    { id: 'enthusiastic', label: 'Enthusiastic', desc: 'Positive, energetic, lots of emojis 🚀', emoji: '🌟' },
    { id: 'casual', label: 'Casual & Friendly', desc: 'Conversational, relaxed, humble', emoji: '☕' },
    { id: 'professional', label: 'Professional', desc: 'Polished, executive-level, clear', emoji: '💼' },
    { id: 'humorous', label: 'Sarcastic & Witty', desc: 'Humorous, creative, memetic', emoji: '😂' },
  ] as const;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    setTimeout(() => {
      if (onSave) onSave(formData);
      setLoading(false);
      setSuccess(true);
    }, 900);
  };

  return (
    <div className="bg-white dark:bg-[#0c0c0e]/40 border border-slate-205 dark:border-white/5 rounded-3xl p-6 relative select-none">
      <div className="mb-6 pb-4 border-b border-slate-101 dark:border-white/5">
        <h3 className="font-display font-black text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Co-pilot Preferences
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
          Configure default scheduling zones, posting channels, and Gemini agent tones.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              Scheduling Timezone
            </label>
            <div className="relative">
              <select
                value={formData.timezone}
                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-850 dark:text-white font-medium cursor-pointer"
              >
                <option value="UTC">Coordinated Universal Time (UTC)</option>
                <option value="EST">Eastern Standard Time (EST - New York)</option>
                <option value="PST">Pacific Standard Time (PST - San Francisco)</option>
                <option value="GMT">Greenwich Mean Time (GMT - London)</option>
                <option value="AEDT">Australian Eastern Time (AEDT - Sydney)</option>
                <option value="JST">Japan Standard Time (JST - Tokyo)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              Default Posting Channel
            </label>
            <div className="relative">
              <select
                value={formData.defaultPlatform}
                onChange={(e) => setFormData({ ...formData, defaultPlatform: e.target.value })}
                className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-500 text-slate-850 dark:text-white font-medium cursor-pointer"
              >
                <option value="linkedin">LinkedIn profile stream</option>
                <option value="twitter">Twitter / X feed</option>
                <option value="instagram">Instagram Direct media</option>
                <option value="facebook">Facebook studio page</option>
              </select>
            </div>
          </div>

        </div>

        {/* Bento Tone Selector */}
        <div className="space-y-3">
          <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
            Preferred Co-pilot AI AI Tone
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tones.map((tone) => {
              const isSelected = formData.aiTone === tone.id;
              return (
                <div
                  key={tone.id}
                  onClick={() => {
                    setFormData({ ...formData, aiTone: tone.id });
                    setSuccess(false);
                  }}
                  className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-gradient-to-br from-violet-500/5 to-indigo-500/5 border-violet-555 shadow-sm shadow-violet-500/2'
                      : 'bg-slate-50/50 dark:bg-zinc-950/20 border-slate-200 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-zinc-900'
                  }`}
                  id={`ai-tone-card-${tone.id}`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-xl" role="img" aria-label={tone.label}>
                      {tone.emoji}
                    </span>
                    {isSelected && (
                      <span className="p-1 rounded-full bg-violet-650 text-white shadow-sm shrink-0">
                        <Check className="w-3 h-3 text-white" />
                      </span>
                    )}
                  </div>
                  <div className="mt-4">
                    <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">
                      {tone.label}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium leading-relaxed block mt-0.5">
                      {tone.desc}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* State Banner Feedback */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="p-3 bg-emerald-50/60 border border-emerald-150 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-400 rounded-xl text-xs flex items-center space-x-2"
            >
              <Check className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Co-pilot writing parameters updated successfully. Agent synced.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Save button */}
        <div className="border-t border-slate-101 dark:border-white/5 pt-4 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-violet-600 text-white text-xs font-black rounded-xl hover:bg-violet-755 hover:shadow-lg transition cursor-pointer flex items-center space-x-2 disabled:opacity-55"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Syncing Preferences...</span>
              </>
            ) : (
              <span>Save Preferences</span>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
