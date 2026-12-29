import React, { useState, useEffect } from 'react';
import { X, Sparkles, Wand2, Crop, Scissors, RotateCcw, Maximize, AlertCircle, Check, Loader2 } from 'lucide-react';
import { applyTransformation, TransformationConfig } from '../../lib/imagekit/transformations';
import { toast } from 'sonner';

interface AiImageEditorProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  mediaAssetId: string | null;
  onSave: (modifiedUrl: string) => void;
}

interface EditorTool {
  id: 'original' | 'removeBg' | 'retouch' | 'upscale' | 'smartCrop';
  name: string;
  description: string;
  icon: React.ReactNode;
}

export default function AiImageEditor({
  isOpen,
  onClose,
  imageUrl,
  mediaAssetId,
  onSave,
}: AiImageEditorProps) {
  const [activeTool, setActiveTool] = useState<EditorTool['id']>('original');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentRenderUrl, setCurrentRenderUrl] = useState(imageUrl);

  // Tool modifier parameters states
  const [retouchIntensity, setRetouchIntensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [upscaleFactor, setUpscaleFactor] = useState<2 | 4>(2);
  const [cropAspect, setCropAspect] = useState<'1:1' | '16:9' | '4:5'>('1:1');

  // Sync state whenever image modal launches or swaps
  useEffect(() => {
    if (imageUrl) {
      setCurrentRenderUrl(imageUrl);
      setActiveTool('original');
    }
  }, [imageUrl, isOpen]);

  const tools: EditorTool[] = [
    { id: 'original', name: 'Original Photo', description: 'Reset all active transformations', icon: <RotateCcw className="w-4 h-4 text-slate-500" /> },
    { id: 'removeBg', name: 'Remove BG', description: 'AI background subtraction isolate model', icon: <Scissors className="w-4 h-4 text-violet-500" /> },
    { id: 'retouch', name: 'AI Retouch', description: 'Optimizes skin, colors & focus levels', icon: <Wand2 className="w-4 h-4 text-emerald-505" /> },
    { id: 'upscale', name: 'AI Super Resolution', description: 'HD upscale with zero artifact noise', icon: <Maximize className="w-4 h-4 text-amber-505" /> },
    { id: 'smartCrop', name: 'AI Smart Crop', description: 'Crop focused compositions on subject', icon: <Crop className="w-4 h-4 text-pink-505" /> },
  ];

  // Dynamically compute the URL when tool parameters fluctuate
  const updateTransformation = (
    tool: EditorTool['id'],
    options?: {
      intensity?: 'low' | 'medium' | 'high';
      factor?: 2 | 4;
      aspect?: '1:1' | '16:9' | '4:5';
    }
  ) => {
    setIsProcessing(true);
    
    // Simulate real-time neural pipeline load for realistic visual feedback
    setTimeout(() => {
      try {
        const config: TransformationConfig = {
          type: tool,
          intensity: options?.intensity ?? retouchIntensity,
          factor: options?.factor ?? upscaleFactor,
          aspect: options?.aspect ?? cropAspect,
        };

        const resultUrl = applyTransformation(imageUrl, config);
        setCurrentRenderUrl(resultUrl);
      } catch (err) {
        console.error('Error applying transformation:', err);
        toast.error('Failed to construct ImageKit transformation parameters.');
      } finally {
        setIsProcessing(false);
      }
    }, 450);
  };

  const handleSelectTool = (toolId: EditorTool['id']) => {
    setActiveTool(toolId);
    updateTransformation(toolId);
  };

  const handleApply = async () => {
    setIsProcessing(true);
    try {
      const activeConfig = {
        type: activeTool,
        ...(activeTool === 'retouch' ? { intensity: retouchIntensity } : {}),
        ...(activeTool === 'upscale' ? { factor: upscaleFactor } : {}),
        ...(activeTool === 'smartCrop' ? { aspect: cropAspect } : {}),
      };

      // If database record is tracked, save the state securely on the server
      if (mediaAssetId) {
        const response = await fetch(`/api/media/${mediaAssetId}/transform`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transformedUrl: currentRenderUrl,
            transforms: activeConfig,
          }),
        });

        if (!response.ok) {
          throw new Error('Database server rejected image transforms serialization.');
        }
      }

      onSave(currentRenderUrl);
      toast.success('AI Transformation successfully applied.');
      onClose();
    } catch (err: any) {
      console.error('[Transform Save Error]:', err);
      toast.error(err.message || 'Error processing operations on server.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      
      <div className="w-full max-w-4xl h-[600px] bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-2xl relative z-10 flex flex-col justify-between font-sans">
        
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-950">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-5 h-5 text-violet-500 animate-pulse" />
            <span className="font-bold text-sm text-slate-900 dark:text-white">ImageKit Cloud AI Transformations</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Body splitting control vs render visualizer */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          
          {/* Left panel Selection list (4 Cols) */}
          <div className="md:col-span-4 border-r border-slate-100 dark:border-white/5 p-4.5 space-y-3.5 bg-slate-50/30 dark:bg-zinc-950/20 overflow-y-auto">
            <span className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider font-mono">Select AI Engine Tool</span>
            
            <div className="space-y-2">
              {tools.map((tool) => {
                const isActive = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => handleSelectTool(tool.id)}
                    className={`w-full text-left p-3.5 rounded-xl border flex items-center space-x-3.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-violet-500/5 dark:bg-violet-500/10 border-violet-500/80 text-violet-650 dark:text-violet-400 font-bold shadow-xs'
                        : 'border-slate-100 dark:border-white/5 hover:bg-slate-100/60 dark:hover:bg-white/1'
                    }`}
                  >
                    <div className="p-2 bg-white dark:bg-zinc-900 rounded-lg shadow-2xs border border-slate-100 dark:border-white/5">{tool.icon}</div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs leading-tight">{tool.name}</span>
                      <span className="block text-[9.5px] leading-snug text-slate-400 mt-0.5 truncate">{tool.description}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Nested modifiers panel depending on tool */}
            {activeTool === 'retouch' && (
              <div className="pt-3 border-t border-slate-150/45 dark:border-white/5 space-y-2 animate-fade-in">
                <span className="block text-[10px] font-bold text-slate-400 tracking-wide">Intensity Level</span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-105 dark:bg-white/2 rounded-lg border border-slate-200/50 dark:border-white/5">
                  {(['low', 'medium', 'high'] as const).map((level) => (
                    <button
                      key={level}
                      onClick={() => {
                        setRetouchIntensity(level);
                        updateTransformation('retouch', { intensity: level });
                      }}
                      className={`py-1 rounded text-[10px] font-extrabold uppercase tracking-wide cursor-pointer text-center ${
                        retouchIntensity === level
                          ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-3xs'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool === 'upscale' && (
              <div className="pt-3 border-t border-slate-150/45 dark:border-white/5 space-y-2 animate-fade-in">
                <span className="block text-[10px] font-bold text-slate-400 tracking-wide">HD Upscaling Scale</span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-105 dark:bg-white/2 rounded-lg border border-slate-200/50 dark:border-white/5">
                  {([2, 4] as const).map((factor) => (
                    <button
                      key={factor}
                      onClick={() => {
                        setUpscaleFactor(factor);
                        updateTransformation('upscale', { factor });
                      }}
                      className={`py-1 rounded text-[10px] font-extrabold cursor-pointer text-center ${
                        upscaleFactor === factor
                          ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-3xs'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {factor}x Resolution
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool === 'smartCrop' && (
              <div className="pt-3 border-t border-slate-150/45 dark:border-white/5 space-y-2 animate-fade-in">
                <span className="block text-[10px] font-bold text-slate-400 tracking-wide">Output Aspect Ratio</span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-105 dark:bg-white/2 rounded-lg border border-slate-200/50 dark:border-white/5">
                  {(['1:1', '16:9', '4:5'] as const).map((aspect) => (
                    <button
                      key={aspect}
                      onClick={() => {
                        setCropAspect(aspect);
                        updateTransformation('smartCrop', { aspect });
                      }}
                      className={`py-1 rounded text-[10px] font-extrabold cursor-pointer text-center ${
                        cropAspect === aspect
                          ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-3xs'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {aspect}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Render Visualizer Preview panel (8 Cols) */}
          <div className="md:col-span-8 p-6 flex flex-col justify-center items-center relative bg-slate-50/40 dark:bg-black/10 overflow-hidden">
            
            {isProcessing && (
              <div className="absolute inset-0 bg-white/70 dark:bg-black/85 backdrop-blur-xs z-30 flex flex-col justify-center items-center">
                <Loader2 className="w-8 h-8 text-violet-500 animate-spin mb-2" />
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">Reconstructing image transforms chain...</span>
                <p className="text-[10px] text-slate-400 mt-1 pl-1">Syncing non-destructive real-time preview URL</p>
              </div>
            )}

            {/* Framed Image Canvas Box */}
            <div className="w-full max-w-[480px] aspect-[4/3] rounded-2xl border border-slate-200/60 dark:border-white/10 overflow-hidden flex items-center justify-center bg-zinc-950 p-2 shadow-inner">
              <img
                src={currentRenderUrl}
                alt="Cloud transformation dynamic output"
                className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="mt-4 flex items-center space-x-1.5 text-[10px] text-slate-400 tracking-wide font-mono">
              <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="leading-none text-slate-405">Real-time parameters: {activeTool === 'original' ? 'None' : `active-chain-tr [${activeTool}]`}</span>
            </div>
          </div>
        </div>

        {/* Modal Controls Footer */}
        <div className="px-6 py-4.5 border-t border-slate-100 dark:border-white/5 flex items-center justify-end space-x-3.5 bg-slate-50/50 dark:bg-[#070707]">
          <button onClick={onClose} className="px-4 py-2 border border-slate-200 dark:border-white/10 dark:hover:bg-white/2 hover:bg-slate-100 rounded-xl text-xs font-bold cursor-pointer transition">Cancel</button>
          <button onClick={handleApply} className="px-4.5 py-2 bg-violet-605 hover:bg-violet-700 hover:shadow-violet-605/10 text-white text-xs font-extrabold rounded-xl shadow-lg flex items-center space-x-2 cursor-pointer transition active:scale-95">
            <Check className="w-4 h-4" />
            <span>Apply & Save</span>
          </button>
        </div>
      </div>
    </div>
  );
}
