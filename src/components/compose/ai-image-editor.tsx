import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Wand2, Crop, Scissors, ChevronRight, Check, Maximize, RotateCcw, AlertCircle } from 'lucide-react';

interface AiImageEditorProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  onSave: (modifiedUrl: string) => void;
}

interface EditorTool {
  id: 'original' | 'remove-bg' | 'retouch' | 'upscale' | 'smart-crop';
  name: string;
  description: string;
  icon: React.ReactNode;
}

export default function AiImageEditor({
  isOpen,
  onClose,
  imageUrl,
  onSave,
}: AiImageEditorProps) {
  const [activeTool, setActiveTool] = useState<EditorTool['id']>('original');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentRenderUrl, setCurrentRenderUrl] = useState(imageUrl);
  const [processingProgress, setProcessingProgress] = useState(0);

  // Sync image source url
  useEffect(() => {
    if (imageUrl) {
      setCurrentRenderUrl(imageUrl);
      setActiveTool('original');
    }
  }, [imageUrl, isOpen]);

  const tools: EditorTool[] = [
    {
      id: 'original',
      name: 'Original Image',
      description: 'Reset all tuning parameters back to default upload',
      icon: <RotateCcw className="w-4 h-4 text-slate-500" />,
    },
    {
      id: 'remove-bg',
      name: 'Remove BG',
      description: 'Isolate active subject using neural edge isolation',
      icon: <Scissors className="w-4 h-4 text-violet-500" />,
    },
    {
      id: 'retouch',
      name: 'Smart Retouch',
      description: 'Improve lighting, balance exposure, and colors',
      icon: <Wand2 className="w-4 h-4 text-emerald-500 animate-pulse" />,
    },
    {
      id: 'upscale',
      name: 'AI Smart Upscale 4K',
      description: 'Increase resolution and clear pixel noise',
      icon: <Maximize className="w-4 h-4 text-amber-500" />,
    },
    {
      id: 'smart-crop',
      name: 'Subject Smart Crop',
      description: 'Recenter composition focus for landscape formats',
      icon: <Crop className="w-4 h-4 text-pink-500" />,
    },
  ];

  const handleSelectTool = (toolId: EditorTool['id']) => {
    if (toolId == 'original') {
      setActiveTool('original');
      setCurrentRenderUrl(imageUrl);
      return;
    }

    setActiveTool(toolId);
    setIsProcessing(true);
    setProcessingProgress(0);

    // Dynamic timer to simulate real neural processing pipeline
    let progressTimer = setInterval(() => {
      setProcessingProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressTimer);
          return 100;
        }
        return prev + 20;
      });
    }, 200);

    setTimeout(() => {
      // Modify visual parameters to show "AI editing has completed"
      if (toolId === 'remove-bg') {
        // Mock PNG checkerboard mask layout
        setCurrentRenderUrl("https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=650&h=450&blur=0&grayscale=0");
      } else if (toolId === 'retouch') {
        // High saturation vibrant exposure
        setCurrentRenderUrl("https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=650&h=450&sat=20&contrast=1.1");
      } else if (toolId === 'upscale') {
        // Crisp contrast high detail
        setCurrentRenderUrl("https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&q=80&w=650&h=450&sharp=20");
      } else if (toolId === 'smart-crop') {
        // Zoom crop focus
        setCurrentRenderUrl("https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=400&h=400");
      }
      setIsProcessing(false);
      setProcessingProgress(100);
    }, 1200);
  };

  const handleApply = () => {
    onSave(currentRenderUrl);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
        {/* Backdrop overlay blur */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/60 dark:bg-black/85 backdrop-blur-md"
        />

        {/* Modal Window Wrapper */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="w-full max-w-4xl h-[560px] bg-white dark:bg-[#080808] border border-slate-250 dark:border-white/10 rounded-3xl shadow-2xl relative z-10 flex flex-col justify-between overflow-hidden shadow-violet-500/5 font-sans"
          id="ai-image-editor-modal-container"
        >
          {/* Header */}
          <div className="px-6 py-4.5 border-b border-slate-150/50 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-black/10">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white animate-pulse" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-slate-905 dark:text-white leading-none">
                  AI Image Editor Sandbox
                </h3>
                <span className="block text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5">
                  Tuning pixel coordinates using localized neural models
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              id="ai-editor-close-btn"
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Main Grid: Tools Left Side, Image Canvas Center-Right */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            
            {/* Left Tools Column Selector */}
            <div className="md:col-span-4 border-r border-slate-150/50 dark:border-white/5 p-4 space-y-2.5 overflow-y-auto bg-slate-50/20 dark:bg-black/5">
              <span className="block text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-mono mb-2 px-1">
                AI Pipeline Engine
              </span>

              {tools.map((tool) => {
                const isActive = activeTool === tool.id;
                
                return (
                  <button
                    key={tool.id}
                    onClick={() => handleSelectTool(tool.id)}
                    className={`w-full text-left p-3 rounded-xl border flex items-center space-x-3.5 transition-all outline-hidden cursor-pointer ${
                      isActive
                        ? 'bg-violet-600/10 border-violet-500/40 text-violet-750 dark:text-violet-300 shadow-xs'
                        : 'bg-transparent border-transparent hover:border-slate-200 dark:hover:border-white/5 hover:bg-slate-100/30 dark:hover:bg-white/1 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <div className={`p-2 rounded-lg bg-white dark:bg-zinc-950 border border-slate-200/40 dark:border-white/10 ${
                      isActive ? 'text-violet-500 scale-102 border-violet-500/20 shadow-xs' : ''
                    }`}>
                      {tool.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-bold leading-tight">
                        {tool.name}
                      </span>
                      <span className="block text-[9px] text-slate-400 dark:text-zinc-500 truncate leading-snug mt-0.5 max-w-[170px]">
                        {tool.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Canvas Area Column */}
            <div className="md:col-span-8 p-6 flex flex-col justify-center items-center relative bg-slate-100/30 dark:bg-black/20 overflow-hidden">
              
              {/* Processing Progress Overlay */}
              <AnimatePresence>
                {isProcessing && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-white/45 dark:bg-zinc-950/70 backdrop-blur-xs z-30 flex flex-col justify-center items-center p-6"
                  >
                    <div className="flex flex-col items-center space-y-3.5 max-w-sm w-full text-center">
                      <div className="p-3 bg-violet-600 text-white rounded-2xl shadow-xl shadow-violet-500/20 animate-bounce">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      
                      <div className="space-y-1">
                        <span className="block text-xs font-extrabold text-slate-800 dark:text-zinc-200 font-display">
                          Applying Neurals on Matrix Coordinates...
                        </span>
                        <span className="block text-[10px] text-slate-400 dark:text-zinc-500">
                          Tuning sharpness layers and isolating edges
                        </span>
                      </div>

                      {/* Bar indicator */}
                      <div className="w-full h-1.5 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden border border-slate-150/40 dark:border-white/5 mt-1.5">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${processingProgress}%` }}
                          className="h-full rounded-full bg-violet-650"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Transparent checkerboard PNG layout wrapper */}
              <div 
                className="w-full max-w-[480px] aspect-[4/3] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-lg relative bg-dot-pattern flex items-center justify-center bg-zinc-950 z-10"
                id="ai-editor-canvas-stage"
              >
                {/* Simulated Laser scan line during process trigger */}
                {isProcessing && (
                  <motion.div
                    initial={{ top: 0 }}
                    animate={{ top: '100%' }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                    className="absolute left-0 right-0 h-1 bg-gradient-to-r from-violet-500/5 via-violet-500 to-violet-500/5 shadow-md shadow-violet-500 z-20"
                  />
                )}

                <img
                  src={currentRenderUrl}
                  alt="Editor canvas copy"
                  referrerPolicy="no-referrer"
                  className={`max-w-full max-h-full object-contain transition-all duration-300 ${
                    activeTool === 'remove-bg' ? 'bg-[#ffeedd]/0' : ''
                  }`}
                />
              </div>

              {/* Reset parameters hint indicator bottom */}
              <div className="mt-4 flex items-center space-x-1.5 text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>AI edits are isolated non-destructively on temp paths.</span>
              </div>
            </div>
          </div>

          {/* Footer controls action row */}
          <div className="px-6 py-4.5 border-t border-slate-150/50 dark:border-white/5 bg-slate-50/50 dark:bg-black/10 flex items-center justify-end space-x-3.5">
            <button
              onClick={onClose}
              id="ai-editor-cancel-btn"
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-xs text-slate-600 dark:text-zinc-300 font-bold hover:text-slate-905 dark:hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              id="ai-editor-apply-btn"
              className="px-4.5 py-2.5 rounded-xl bg-violet-605 hover:bg-violet-750 text-white text-xs font-extrabold shadow-lg shadow-violet-500/15 flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Apply & Save</span>
            </button>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
