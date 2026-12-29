import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, ShieldCheck, MailOpen, AlertTriangle, Loader2 } from 'lucide-react';

interface NotificationTogglesProps {
  initialData?: {
    onPublish: boolean;
    onFail: boolean;
    onWeeklyDigest: boolean;
  };
  onSave?: (data: { onPublish: boolean; onFail: boolean; onWeeklyDigest: boolean }) => void;
}

export default function NotificationToggles({ initialData, onSave }: NotificationTogglesProps) {
  const [toggles, setToggles] = useState(
    initialData || {
      onPublish: true,
      onFail: true,
      onWeeklyDigest: false,
    }
  );

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleToggle = (key: keyof typeof toggles) => {
    setToggles({ ...toggles, [key]: !toggles[key] });
    setSuccess(false);
  };

  const handleFormSave = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    setTimeout(() => {
      if (onSave) onSave(toggles);
      setLoading(false);
      setSuccess(true);
    }, 800);
  };

  return (
    <div className="bg-white dark:bg-[#0c0c0e]/40 border border-slate-205 dark:border-white/5 rounded-3xl p-6 relative select-none">
      <div className="mb-6 pb-4 border-b border-slate-101 dark:border-white/5">
        <h3 className="font-display font-black text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Notification Rules
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
          Activate event-triggered updates and configure operational email pipelines.
        </p>
      </div>

      <form onSubmit={handleFormSave} className="space-y-5">
        <div className="space-y-4">
          
          {/* Toggle 1: Post Published Alert */}
          <div className="flex items-start justify-between p-4 bg-slate-50 dark:bg-zinc-900/30 rounded-2xl border border-slate-150/40 dark:border-white/2">
            <div className="flex items-start space-x-3.5 pr-2">
              <div className="p-2 bg-violet-50 dark:bg-violet-950/20 text-violet-555 rounded-xl shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4 text-violet-500" />
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Post Published Alert
                </span>
                <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                  Send immediate receipt notifications whenever a scheduled element publishes successfully.
                </p>
              </div>
            </div>
            {/* Custom Toggle Switch */}
            <button
              type="button"
              onClick={() => handleToggle('onPublish')}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none shrink-0 ${
                toggles.onPublish ? 'bg-violet-600' : 'bg-slate-200 dark:bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  toggles.onPublish ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 2: Failed Broadcast Report */}
          <div className="flex items-start justify-between p-4 bg-slate-50 dark:bg-zinc-900/30 rounded-2xl border border-slate-150/40 dark:border-white/2">
            <div className="flex items-start space-x-3.5 pr-2">
              <div className="p-2 bg-red-50 dark:bg-red-950/25 text-red-500 rounded-xl shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4 text-red-550" />
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Failed Broadcast Report
                </span>
                <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                  Acquire urgent status notifications if authentications drop or a platform rejects scheduled broadcasts.
                </p>
              </div>
            </div>
            {/* Custom Toggle Switch */}
            <button
              type="button"
              onClick={() => handleToggle('onFail')}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none shrink-0 ${
                toggles.onFail ? 'bg-violet-600' : 'bg-slate-200 dark:bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  toggles.onFail ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 3: Weekly Summary Digest */}
          <div className="flex items-start justify-between p-4 bg-slate-50 dark:bg-zinc-900/30 rounded-2xl border border-slate-150/40 dark:border-white/2">
            <div className="flex items-start space-x-3.5 pr-2">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500 rounded-xl shrink-0 mt-0.5">
                <MailOpen className="w-4 h-4 text-indigo-550" />
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Weekly Summary Digest
                </span>
                <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                  Compile engagement parameters, clicked URLs counts, and growth metrics into an editorial email digest.
                </p>
              </div>
            </div>
            {/* Custom Toggle Switch */}
            <button
              type="button"
              onClick={() => handleToggle('onWeeklyDigest')}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none shrink-0 ${
                toggles.onWeeklyDigest ? 'bg-violet-600' : 'bg-slate-205 dark:bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  toggles.onWeeklyDigest ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

        </div>

        {/* Saved feedback */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="p-3 bg-emerald-50/60 border border-emerald-150 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-450 rounded-xl text-xs"
            >
              System committed alert toggles safely. Custom digests scheduled.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action button */}
        <div className="border-t border-slate-100 dark:border-white/5 pt-4 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-violet-600 text-white text-xs font-black rounded-xl hover:bg-violet-755 hover:shadow-lg transition cursor-pointer flex items-center space-x-2 disabled:opacity-55"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Syncing Alerts...</span>
              </>
            ) : (
              <span>Save Rules</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
