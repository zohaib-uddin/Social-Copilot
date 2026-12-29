import React, { useState, useRef } from 'react';
import { Upload, Sparkles, Trash2, Wand2, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface MediaUploaderProps {
  mediaUrl: string | null;
  onUploadSuccess: (url: string, assetId: string, fileType?: 'image' | 'video') => void;
  onClearMedia: () => void;
  onTriggerAiEditor: () => void;
}

export default function MediaUploader({
  mediaUrl,
  onUploadSuccess,
  onClearMedia,
  onTriggerAiEditor,
}: MediaUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const executeUpload = async (file: File) => {
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      toast.error('Only image and video uploads are permitted.');
      return;
    }

    if (isImage && file.size > 5 * 1024 * 1024) {
      toast.error('Image size exceeds the 5MB limit.');
      return;
    }

    if (isVideo && file.size > 500 * 1024 * 1024) {
      toast.error('Video size exceeds the 500MB limit.');
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Server upload failed.');
      }

      const data = await response.json();
      if (data.success && data.mediaAsset) {
        onUploadSuccess(data.mediaAsset.url, data.mediaAsset.id, isVideo ? 'video' : 'image');
        toast.success(isVideo ? 'Video uploaded successfully!' : 'Visual asset successfully processed and uploaded!');
      } else {
        throw new Error(data.error || 'Failed to parse upload metadata.');
      }
    } catch (err: any) {
      console.error('[Media Upload Failure]:', err);
      toast.error(err.message || 'Network error encountered during media upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DropEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      executeUpload(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      executeUpload(files[0]);
    }
  };

  const handleContainerClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const isVideoUrl = mediaUrl && (mediaUrl.match(/\.(mp4|webm|ogg|mov|m4v)$/i) || mediaUrl.includes('/uploads/'));

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-950/85 border border-slate-205 dark:border-white/10 shadow-sm space-y-4" id="media-attachments-container">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Media Attachments</h3>
          <p className="text-[11px] text-slate-500 dark:text-zinc-405 mt-0.5 font-sans">Photos, videos, mockups associated with your creative queue</p>
        </div>

        {mediaUrl && (
          <button
            onClick={onClearMedia}
            className="text-[10px] text-rose-500 hover:text-rose-600 font-extrabold flex items-center space-x-1 cursor-pointer transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Attachment</span>
          </button>
        )}
      </div>

      <div className="relative font-sans">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*,video/*"
          className="hidden"
        />

        {!mediaUrl ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleContainerClick}
            className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all h-48 select-none relative ${
              isDragOver
                ? 'border-violet-500 bg-violet-500/5'
                : 'border-slate-300 dark:border-white/10 bg-slate-50/50 dark:bg-white/1 hover:bg-slate-100/40 hover:dark:bg-white/3'
            }`}
          >
            {isUploading ? (
              <div className="flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-violet-500 animate-spin mb-3" />
                <span className="text-xs font-bold text-slate-705 dark:text-zinc-200">Processing & Syncing Media...</span>
                <p className="text-[10px] text-slate-400 mt-1">Please wait while media is saved and indexed</p>
              </div>
            ) : (
              <>
                <div className="p-3 bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-white/10 rounded-xl mb-3 shadow-xs">
                  <Upload className="w-5 h-5 text-violet-500" />
                </div>
                <span className="block text-xs font-bold text-slate-800 dark:text-zinc-200">Drag & Drop file here, or click to browse</span>
                <p className="text-[10px] text-slate-405 mt-1 max-w-xs">Supports Images (up to 5MB) and Videos (up to 500MB)</p>
              </>
            )}
          </div>
        ) : (
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 flex items-center justify-center bg-zinc-950 h-52 group">
            {isVideoUrl ? (
              <video src={mediaUrl} className="w-full h-full object-contain bg-black" controls />
            ) : (
              <img src={mediaUrl} alt="Visual attached" className="w-full h-full object-cover" />
            )}

            {!isVideoUrl && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTriggerAiEditor();
                }}
                className="absolute top-4 left-4 px-3.5 py-2 bg-violet-605 hover:bg-violet-750 font-extrabold text-white text-[10px] rounded-xl shadow-lg flex items-center space-x-1.5 cursor-pointer z-10 font-sans transition-all active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>AI Photo Edit</span>
              </button>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4 pointer-events-none">
              <span className="text-[9px] font-mono text-zinc-300">
                {isVideoUrl ? 'CDN Video Asset' : 'CDN Image Asset'}
              </span>
              {!isVideoUrl && (
                <button onClick={onTriggerAiEditor} className="p-2 rounded-xl bg-white/15 hover:bg-white/20 pointer-events-auto text-white cursor-pointer select-auto transition font-bold flex items-center space-x-1 text-[10px]">
                  <Wand2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
