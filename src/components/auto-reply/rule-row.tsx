import React from 'react';
import { motion } from 'motion/react';
import { Edit2, Trash2, Twitter, Linkedin, Instagram, Facebook, Sparkles, MessageSquare, Tag, AlertCircle } from 'lucide-react';

export interface AutoReplyRuleExtended {
  id: string;
  accountId: string;
  platform: string;
  username: string;
  triggerType: 'keyword' | 'any';
  keywords: string[];
  useAI: boolean;
  staticResponse: string;
  isActive: boolean;
}

interface RuleRowProps {
  key?: string;
  rule: AutoReplyRuleExtended;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit?: (rule: AutoReplyRuleExtended) => void;
}

export default function RuleRow({ rule, onToggle, onDelete, onEdit }: RuleRowProps) {
  // Map platform to colors and icons
  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'twitter':
      case 'x':
        return <Twitter className="w-4 h-4 text-zinc-900 dark:text-white" />;
      case 'linkedin':
        return <Linkedin className="w-4 h-4 text-blue-600" />;
      case 'instagram':
        return <Instagram className="w-4 h-4 text-pink-500" />;
      case 'facebook':
        return <Facebook className="w-4 h-4 text-blue-500" />;
      default:
        return <MessageSquare className="w-4 h-4 text-violet-500" />;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="group relative flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0c0c0e]/60 border border-slate-200/50 dark:border-white/5 hover:bg-slate-50/50 dark:hover:bg-white/1 transition-all duration-200 gap-4 select-none mr-1"
      id={`rule-item-row-${rule.id}`}
    >
      <div className="flex items-start space-x-3.5 min-w-0">
        {/* Linked social profile launcher badge */}
        <div className="p-3 bg-slate-50 dark:bg-zinc-900 rounded-xl border border-slate-200/40 dark:border-white/5 shrink-0 flex items-center justify-center relative">
          {getPlatformIcon(rule.platform)}
          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-black" />
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-slate-800 dark:text-zinc-200">
              @{rule.username}
            </span>
            <span className="text-[10px] text-slate-400 capitalize bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded-md font-bold">
              {rule.platform}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Trigger Badge */}
            <span className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-105 text-slate-600 dark:bg-zinc-800/80 dark:text-zinc-350 border border-slate-200/50 dark:border-white/3">
              {rule.triggerType === 'keyword' ? (
                <>
                  <Tag className="w-3 h-3 text-violet-500" />
                  <span>
                    Keywords:{' '}
                    {rule.keywords.length > 0 ? rule.keywords.join(', ') : 'None'}
                  </span>
                </>
              ) : (
                <>
                  <MessageSquare className="w-3 h-3 text-blue-500" />
                  <span>Any Comment</span>
                </>
              )}
            </span>

            {/* Response Type Badge */}
            <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
              rule.useAI 
                ? 'bg-violet-50 text-violet-750 dark:bg-violet-950/40 dark:text-violet-300 border border-violet-100/50 dark:border-violet-900/40'
                : 'bg-indigo-50 text-indigo-750 dark:bg-indigo-950/40 dark:text-indigo-300 border border-indigo-100/50 dark:border-indigo-900/40'
            }`}>
              {rule.useAI ? (
                <>
                  <Sparkles className="w-3 h-3 animate-pulse text-amber-500" />
                  <span>Gemini AI</span>
                </>
              ) : (
                <>
                  <MessageSquare className="w-3 h-3" />
                  <span>Static Reply</span>
                </>
              )}
            </span>
          </div>

          {/* Static Response text preview */}
          {!rule.useAI && rule.staticResponse && (
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-sans italic line-clamp-1 max-w-sm pl-1 font-medium select-none">
              "{rule.staticResponse}"
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end space-x-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-white/2">
        {/* Toggle active / disabled switch */}
        <div className="flex items-center space-x-2">
          <span className={`text-[10px] font-black uppercase tracking-wider ${
            rule.isActive ? 'text-emerald-500' : 'text-slate-405 dark:text-zinc-500'
          }`}>
            {rule.isActive ? 'Active' : 'Muted'}
          </span>
          <button
            onClick={() => onToggle(rule.id)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 ease-in-out focus:outline-none ${
              rule.isActive ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-zinc-800'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-150 ease-in-out ${
                rule.isActive ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Action icons (fade/slide in on card hover) */}
        <div className="flex items-center space-x-1 sm:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {onEdit && (
            <button
              onClick={() => onEdit(rule)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              title="Edit Rule Settings"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => onDelete(rule.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition cursor-pointer"
            title="Delete Trigger Rule"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
