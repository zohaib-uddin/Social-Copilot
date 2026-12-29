import React, { useState } from 'react';
import { Sparkles, Wand2, RefreshCw, Layers, Smile } from 'lucide-react';
import { toast } from 'sonner';

interface CaptionEditorProps {
  content: string;
  onChangeContent: (val: string) => void;
}

const TONES = [
  { id: 'Engaging', label: '✨ Engaging' },
  { id: 'Professional', label: '💼 Professional' },
  { id: 'Humorous', label: '🎭 Humorous' },
  { id: 'Informative', label: '🧠 Informative' },
  { id: 'Promotional', label: '🚀 Promotional' },
];

const PLATFORMS = [
  { id: 'twitter', label: 'X / Twitter' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'youtube', label: 'YouTube' },
];

export default function CaptionEditor({ content, onChangeContent }: CaptionEditorProps) {
  const [aiPrompt, setAiPrompt] = useState('');
  const [selectedTone, setSelectedTone] = useState('Engaging');
  const [selectedPlatform, setSelectedPlatform] = useState('twitter');
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const maxLength = 2100; // supports long descriptions for linkedin & youtube

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiPrompt.trim()) {
      toast.error('Please enter a creative context/prompt first.');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt,
          platform: selectedPlatform,
          tone: selectedTone,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server error generating caption.');
      }

      const data = await response.json();
      if (data.success && data.caption) {
        onChangeContent(data.caption);
        setSuggestions(data.suggestions || []);
        toast.success(`Successfully generated ${selectedPlatform} copy!`);
      } else {
        throw new Error(data.error || 'Generative process failed.');
      }
    } catch (err: any) {
      console.error('[Generate Caption Error]:', err);
      toast.error(err.message || 'Connecting to Gemini API failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplySuggestion = (suggestion: string) => {
    onChangeContent(suggestion);
    toast.success('Alternative idea applied onto caption editor!');
  };

  const getCharCounterColor = () => {
    const ratio = content.length / 280; // normalized for standard twitter length feedback
    if (ratio >= 1.2) return 'text-slate-400 font-normal';
    if (ratio >= 0.9) return 'text-rose-500 font-extrabold';
    if (ratio >= 0.75) return 'text-amber-500 font-extrabold';
    return 'text-slate-400 dark:text-zinc-500';
  };

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-950/80 border border-slate-205 dark:border-white/10 shadow-sm space-y-5" id="caption-content-editor-container">
      {/* Container Header */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Caption & Content</h3>
          <p className="text-[11px] text-slate-500 dark:text-zinc-405 mt-0.5">Draft your social post copy with interactive AI assistant</p>
        </div>
        <span className={`text-[10px] font-mono leading-none ${getCharCounterColor()}`}>
          {content.length} characters
        </span>
      </div>

      {/* Main Text Editor Area */}
      <div className="relative">
        {isGenerating && (
          <div className="absolute inset-0 bg-white/70 dark:bg-zinc-950/85 backdrop-blur-xs rounded-xl z-20 flex flex-col justify-center items-center px-6 space-y-4">
            <div className="flex items-center space-x-2 text-violet-600 dark:text-violet-400">
              <Sparkles className="w-5 h-5 animate-spin mr-1.5" />
              <span className="text-xs font-bold font-sans">Gemini AI drafting copy...</span>
            </div>
            <div className="space-y-2 w-full max-w-sm">
              <div className="h-3 bg-slate-200 dark:bg-white/10 rounded-md w-full animate-pulse" />
              <div className="h-3 bg-slate-200 dark:bg-white/10 rounded-md w-11/12 animate-pulse" />
              <div className="h-3 bg-slate-205 dark:bg-white/5 rounded-md w-4/5 animate-pulse" />
            </div>
          </div>
        )}

        <textarea
          value={content}
          onChange={(e) => onChangeContent(e.target.value)}
          placeholder="What's on your mind? Highlight context, or type directly..."
          id="compose-post-caption-textarea"
          maxLength={maxLength}
          rows={6}
          className="w-full p-4.5 rounded-xl bg-slate-50/50 dark:bg-white/3 border border-slate-200 dark:border-white/5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-1 focus:ring-violet-500 focus:outline-hidden leading-relaxed resize-none font-sans"
        />
      </div>

      {/* AI Prompt Construction Bar */}
      <form onSubmit={handleGenerate} className="space-y-3.5 bg-slate-50/60 dark:bg-white/2 p-4 rounded-xl border border-slate-150 dark:border-white/5" id="ai-assistant-setup-bar">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 font-sans">
          
          {/* Target Prompt Input */}
          <div className="flex items-center space-x-2.5 flex-1 bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-white/5 px-3 py-1.5 rounded-lg">
            <Wand2 className="w-3.5 h-3.5 text-violet-500 shrink-0" />
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Prompt context (e.g., 'funny product teaser', 'value-driven advice')"
              className="bg-transparent border-0 text-xs text-slate-800 dark:text-zinc-200 placeholder-slate-400 focus:outline-hidden flex-1 w-full"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Tone Selector */}
            <select
              value={selectedTone}
              onChange={(e) => setSelectedTone(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-[11px] text-slate-700 dark:text-zinc-200 focus:outline-hidden cursor-pointer font-bold shrink-0"
              title="Tone Preset"
            >
              {TONES.map((tone) => (
                <option key={tone.id} value={tone.id}>
                  {tone.label}
                </option>
              ))}
            </select>

            {/* Platform Optimizer Selection */}
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-[11px] text-slate-700 dark:text-zinc-200 focus:outline-hidden cursor-pointer font-bold shrink-0"
              title="Optimize Platform Layout"
            >
              {PLATFORMS.map((plat) => (
                <option key={plat.id} value={plat.id}>
                  📱 {plat.label}
                </option>
              ))}
            </select>

            {/* Generate Action Button */}
            <button
              type="submit"
              disabled={isGenerating}
              className="px-4 py-1.5 bg-violet-605 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg text-xs font-extrabold flex items-center justify-center space-x-1.5 cursor-pointer transition shrink-0"
            >
              <Sparkles className="w-3 h-3 text-white" />
              <span>{content ? 'Regenerate' : 'Generate'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Alternative Recommendations output panel */}
      {suggestions.length > 0 && (
        <div className="pt-2 space-y-2.5 font-sans animate-fade-in">
          <div className="flex items-center space-x-1 text-[10px] uppercase tracking-wider font-extrabold text-slate-400">
            <Smile className="w-3.5 h-3.5" />
            <span>Alternative AI Hooks & Suggestions</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {suggestions.map((suggestion, index) => (
              <div
                key={index}
                onClick={() => handleApplySuggestion(suggestion)}
                className="p-3 text-left bg-slate-50 hover:bg-violet-50/40 dark:bg-white/1 dark:hover:bg-violet-950/20 border border-slate-200/50 dark:border-white/5 rounded-xl cursor-pointer transition group relative"
              >
                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-zinc-300 pr-12 line-clamp-2">
                  {suggestion}
                </p>
                <span className="absolute top-1/2 -translate-y-1/2 right-3 text-[9px] font-bold text-violet-600 bg-violet-100 dark:bg-violet-950 dark:text-violet-300 py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-all">
                  Use This
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
