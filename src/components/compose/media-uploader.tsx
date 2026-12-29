import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, Sparkles, Image as ImageIcon, Trash2, Edit3, Wand2 } from 'lucide-react';

interface MediaUploaderProps {
  mediaUrl: string | null;
  onUploadSuccess: (url: string) => void;
  onClearMedia: () => void;
  onTriggerAiEditor: () => void;
}

const mockPresetImages = [
  "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=650&h=450",
  "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=650&h=450",
  "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&q=80&w=650&h=450",
];

export default function MediaUploader({
  mediaUrl,
  onUploadSuccess,
  onClearMedia,
  onTriggerAiEditor,
}: MediaUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [showPresetMenu, setShowPresetMenu] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    // Mimic drop success by populating preset
    onUploadSuccess(mockPresetImages[0]);
  };

  const selectPreset = (url: string) => {
    onUploadSuccess(url);
    setShowPresetMenu(false);
  };

  return (
    <div className="p-6 rounded-2xl glass-card border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4" id="media-attachments-container">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
            Media Attachments
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
            Photos, mockups, or documents associated with this schedule
          </p>
        </div>

        {mediaUrl && (
          <button
            onClick={onClearMedia}
            className="text-[10px] text-rose-500 hover:text-rose-600 font-extrabold flex items-center space-x-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="relative font-sans">
        <AnimatePresence mode="wait">
          {!mediaUrl ? (
            /* Drag and Drop Zone Container */
            <motion.div
              key="uploader-dropzone"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => setShowPresetMenu(!showPresetMenu)}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all h-48 select-none relative ${
                isDragOver
                  ? 'border-violet-500 bg-violet-500/5'
                  : 'border-slate-300 dark:border-white/10 bg-slate-100/10 dark:bg-white/1 hover:bg-slate-100/30 dark:hover:bg-white/3'
              }`}
            >
              <div className="p-3 bg-white dark:bg-zinc-950/60 border border-slate-200/50 dark:border-white/10 rounded-xl mb-3 shadow-xs">
                <Upload className="w-5 h-5 text-violet-500" />
              </div>
              <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">
                Drag & Drop files or click to add media
              </span>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1 leading-normal max-w-xs">
                Supports PNG, JPEG, GIF up to 5MB (or select presets click)
              </p>

              {/* presets pop-dropdown */}
              {showPresetMenu && (
                <div 
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-2.5 rounded-2xl shadow-xl z-30 flex items-center space-x-2.5 animate-fade-in"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 tracking-wider uppercase font-mono pl-1">
                    Presets:
                  </span>
                  {mockPresetImages.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt="Preset thumbnail option"
                      className="w-10 h-8 rounded-lg object-cover hover:scale-105 border border-slate-200 dark:border-white/10 transition"
                      onClick={() => selectPreset(src)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            /* Uploaded Media Preview Frame with AI Edit button */
            <motion.div
              key="uploader-preview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 flex items-center justify-center bg-slate-950 hover:shadow-lg transition-shadow group h-48"
            >
              <img
                src={mediaUrl}
                alt="Uploaded attachment preview copy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-101 transition duration-500"
              />

              {/* AI Image editor trigger floating badge top-left corner */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onTriggerAiEditor();
                }}
                className="absolute top-4 left-4 px-3 py-1.5 bg-violet-600 hover:bg-violet-750 text-white text-[10px] font-extrabold rounded-xl shadow-lg shadow-violet-600/30 flex items-center space-x-1.5 transition select-none cursor-pointer z-10 font-sans"
              >
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>AI Photo Edit</span>
              </motion.button>

              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4 pointer-events-none">
                <span className="text-[9px] font-mono text-zinc-300">
                  MockupAttachment.jpg (650 × 450)
                </span>
                
                <button
                  type="button"
                  onClick={onTriggerAiEditor}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 pointer-events-auto transition text-white"
                  title="Photo Tuning Panel"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
