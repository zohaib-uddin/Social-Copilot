import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RefreshCw, Wand2, ArrowRight } from 'lucide-react';

interface CaptionEditorProps {
  content: string;
  onChangeContent: (val: string) => void;
}

const aiSuggestions = [
  "🚀 Excited to share our latest milestone! We've officially crossed 10K active developers using Social Copilot. Thank you all for trusting us with your workflows! #SaaS #GrowthMindset",
  "The secret to building resilient web apps? Focus purely on clean, modular, and declarative component layers. Keep your styling direct and your state management predictable. Code is poetry! ✍️",
  "Design system refinement is complete for Taskybear! 🐾 Check out the new immersive dark theme configurations with beautiful frosted fluid glass panels. Ready for deployment tomorrow at 10 AM EST!",
  "Simplifying your technology stack is not a compromise. It is the ultimate superpower. True efficiency isn’t about adding volume; it is about absolute execution of the highest priorities. 💡"
];

export default function CaptionEditor({ content, onChangeContent }: CaptionEditorProps) {
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const maxLength = 280;

  const handleGenerate = () => {
    setIsGenerating(true);
    // Simulating skeleton loaders and dynamic copywriting populate
    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * aiSuggestions.length);
      const outputText = aiSuggestions[randomIndex];
      onChangeContent(outputText);
      setIsGenerating(false);
    }, 1500);
  };

  const getCharCounterColor = () => {
    const ratio = content.length / maxLength;
    if (ratio >= 0.9) return 'text-rose-500 font-extrabold';
    if (ratio >= 0.75) return 'text-amber-500 font-extrabold';
    return 'text-slate-400 dark:text-zinc-500';
  };

  return (
    <div className="p-6 rounded-2xl glass-card border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4" id="caption-content-editor-container">
      <div className="flex items-center justify-between pb-1">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
            Caption & Content
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
            Draft your social post copy with interactive AI autocomplete assistance
          </p>
        </div>
        <span className={`text-[10px] font-mono leading-none ${getCharCounterColor()}`}>
          {content.length} / {maxLength}
        </span>
      </div>

      <div className="relative">
        {/* Loading overlay */}
        <AnimatePresence>
          {isGenerating && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/40 dark:bg-black/60 backdrop-blur-xs rounded-xl z-20 flex flex-col justify-center px-6 space-y-3.5"
            >
              <div className="flex items-center space-x-2 text-violet-600 dark:text-violet-400">
                <Sparkles className="w-4.5 h-4.5 animate-spin mr-1.5" />
                <span className="text-xs font-bold font-display">SaaS Writing Agent drafting copy...</span>
              </div>
              {/* skeleton paragraphs */}
              <div className="space-y-2">
                <div className="h-3.5 bg-slate-200/50 dark:bg-white/5 rounded-md w-full animate-pulse" />
                <div className="h-3.5 bg-slate-200/50 dark:bg-white/5 rounded-md w-11/12 animate-pulse" />
                <div className="h-3.5 bg-slate-200/50 dark:bg-white/5 rounded-md w-4/5 animate-pulse" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Caption Text Box */}
        <textarea
          value={content}
          onChange={(e) => onChangeContent(e.target.value)}
          placeholder="What's on your mind? Type standard draft copy or ask our smart Copilot..."
          id="compose-post-caption-textarea"
          maxLength={maxLength}
          rows={5}
          className="w-full p-4.5 rounded-xl bg-slate-100/30 dark:bg-white/2 border border-slate-200/55 dark:border-white/5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-hidden focus:border-violet-500/80 transition-colors leading-relaxed resize-none font-sans"
        />
      </div>

      {/* AI Assistant Navigation Bar */}
      <div 
        className="p-3 bg-slate-50/50 dark:bg-white/2 rounded-xl border border-slate-200/40 dark:border-white/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 font-sans"
        id="ai-assistant-setup-bar"
      >
        <div className="flex items-center space-x-2 flex-1">
          <div className="p-1.5 bg-violet-100 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 rounded-lg">
            <Wand2 className="w-3.5 h-3.5 animate-pulse" />
          </div>
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Prompt: 'SaaS product lunch text' or 'engaging question'..."
            className="bg-transparent border-0 text-xs text-slate-800 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-hidden focus:ring-0 flex-1 py-1"
          />
        </div>
        
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="px-3.5 py-1.5 bg-gradient-to-r from-violet-600 to-indigo-505 hover:opacity-90 disabled:opacity-50 text-white rounded-lg text-[10px] font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer"
        >
          <Sparkles className="w-3 h-3" />
          <span>✨ Generate</span>
        </button>
      </div>
    </div>
  );
}
