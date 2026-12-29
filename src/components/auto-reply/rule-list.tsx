import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sliders, Sparkles, AlertCircle, Plus } from 'lucide-react';
import RuleRow, { AutoReplyRuleExtended } from './rule-row';

interface RuleListProps {
  rules: AutoReplyRuleExtended[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCreateClick: () => void;
  onEdit?: (rule: AutoReplyRuleExtended) => void;
}

export default function RuleList({ rules, onToggle, onDelete, onCreateClick, onEdit }: RuleListProps) {
  return (
    <div className="space-y-4">
      {rules.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="p-10 sm:p-14 text-center border-2 border-dashed border-slate-200 dark:border-white/5 rounded-3xl bg-slate-50/20 dark:bg-zinc-950/10 flex flex-col items-center justify-center select-none"
          id="rule-list-empty-state"
        >
          <div className="p-4 bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 rounded-3xl mb-4 shadow-sm">
            <Sliders className="w-8 h-8" />
          </div>
          <h3 className="font-display font-black text-slate-850 dark:text-white text-base mb-1.5">
            No Auto-Reply Rules Yet
          </h3>
          <p className="text-slate-450 dark:text-zinc-400 text-xs max-w-sm mb-6 leading-relaxed">
            Create trigger configurations that scan target keywords or incoming social messages and instantly route autopilot suggestions.
          </p>
          <button
            onClick={onCreateClick}
            className="px-5 py-2.5 bg-violet-600 text-white rounded-xl text-xs font-black shadow-md hover:shadow-lg hover:bg-violet-750 transition cursor-pointer flex items-center space-x-1.5"
            id="create-first-rule-button"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Rule</span>
          </button>
        </motion.div>
      ) : (
        <div className="space-y-3" id="ruled-row-items-container">
          <AnimatePresence mode="popLayout">
            {rules.map((rule) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                onToggle={onToggle}
                onDelete={onDelete}
                onEdit={onEdit}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
