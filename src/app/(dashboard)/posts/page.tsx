import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { 
  Plus, 
  Search, 
  Calendar, 
  Trash2, 
  Edit3, 
  FolderOpen, 
  ArrowUpDown, 
  AlertCircle,
  X,
  PlusCircle,
  XCircle,
  ChevronRight,
  TrendingUp,
  Globe,
  Loader2,
  Play
} from 'lucide-react';
import { Post, DashboardTab } from '../../../types';
import PostCard from '../../../components/posts/post-card';
import FilterTabs from '../../../components/shared/filter-tabs';
import ViewToggle from '../../../components/shared/view-toggle';
import StatusBadge from '../../../components/posts/status-badge';
import PostDetailModal, { FacebookIcon, TiktokIcon, YouTubeIcon, InstagramIcon, LinkedInIcon } from '../../../components/posts/post-detail-modal';

interface PostsPageProps {
  posts?: Post[];
  onTabChange?: (tab: DashboardTab) => void;
  onDeletePost?: (id: string) => void;
  onUpdatePost?: (id: string, updatedData: Partial<Post>) => Promise<void>;
  userId?: string;
}

export default function PostsPage({
  posts = [],
  onTabChange,
  onDeletePost,
  onUpdatePost,
  userId = 'user_dev'
}: PostsPageProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'draft' | 'scheduled' | 'published' | 'failed'>('all');
  const [viewType, setViewType] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc'>('date-desc');
  
  // Skeletons loader state
  const [isLoading, setIsLoading] = useState(false);

  // Modals state management
  const [viewingPostDetail, setViewingPostDetail] = useState<Post | null>(null);
  
  // Edit post state
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editPlatforms, setEditPlatforms] = useState<string[]>([]);
  const [editMediaUrl, setEditMediaUrl] = useState<string | null>(null);
  const [editPostType, setEditPostType] = useState<string>('text_post');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Reschedule post state
  const [reschedulingPost, setReschedulingPost] = useState<Post | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [isSavingReschedule, setIsSavingReschedule] = useState(false);

  // Delete confirm state
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [isSavingDelete, setIsSavingDelete] = useState(false);

  const todayKHIStr = formatInTimeZone(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');

  // Handle briefs simulation loading skeletons upon tab filter switching
  const handleFilterChange = (filterId: any) => {
    setActiveFilter(filterId);
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  };

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  }, []);

  // Filter criteria application
  const filteredPosts = posts.filter((post) => {
    // 1. Filter by status Tab
    if (activeFilter !== 'all' && post.status !== activeFilter) {
      return false;
    }
    // 2. Filter by search input (strictly omit Twitter/X)
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const contentMatches = post.content.toLowerCase().includes(q);
      const platformMatches = post.platforms
        .filter(plat => plat !== 'twitter')
        .some((plat) => plat.toLowerCase().includes(q));
      return contentMatches || platformMatches;
    }
    return true;
  });

  // Apply sorting
  const sortedPosts = [...filteredPosts].sort((a, b) => {
    const dateA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
    const dateB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
    
    if (sortBy === 'date-desc') {
      return dateB - dateA;
    } else {
      return dateA - dateB;
    }
  });

  // Calculate stats count for filter tab badges
  const getCountForStatus = (status: 'all' | 'draft' | 'scheduled' | 'published' | 'failed') => {
    if (status === 'all') return posts.length;
    return posts.filter(p => p.status === status).length;
  };

  const filterTabsConfig = [
    { id: 'all', label: 'All Posts', count: getCountForStatus('all') },
    { id: 'draft', label: 'Drafts', count: getCountForStatus('draft') },
    { id: 'scheduled', label: 'Scheduled', count: getCountForStatus('scheduled') },
    { id: 'published', label: 'Published', count: getCountForStatus('published') },
    { id: 'failed', label: 'Failed', count: getCountForStatus('failed') },
  ];

  // Map platform names to colored circular indicators (removing Twitter references)
  const getPlatformIcon = (platform: string) => {
    const norm = platform.toLowerCase();
    if (norm.includes('facebook')) {
      return <FacebookIcon className="w-3.5 h-3.5 text-[#1877F2]" />;
    }
    if (norm.includes('instagram')) {
      return <InstagramIcon className="w-3.5 h-3.5 text-pink-500" />;
    }
    if (norm.includes('youtube')) {
      return <YouTubeIcon className="w-3.5 h-3.5 text-[#FF0000]" />;
    }
    if (norm.includes('tiktok')) {
      return <TiktokIcon className="w-3.5 h-3.5 text-gray-900 dark:text-white" />;
    }
    if (norm.includes('linkedin')) {
      return <LinkedInIcon className="w-3.5 h-3.5 text-[#0A66C2]" />;
    }
    return <Globe className="w-3.5 h-3.5 text-[#0A66C2]" />;
  };

  // Launch Edit post pre-filled with data
  const handleOpenEdit = (post: Post) => {
    setEditingPost(post);
    setEditContent(post.content);
    setEditPlatforms(post.platforms.filter(plat => plat !== 'twitter'));
    setEditMediaUrl(post.mediaUrl || null);
    setEditPostType(post.postType || 'text_post');
  };

  const uploadToImageKit = async (file: File): Promise<string> => {
    try {
      const authRes = await fetch('/api/media/auth');
      if (!authRes.ok) throw new Error(`Status: ${authRes.status}`);
      const text = await authRes.text();
      if (text.trim().startsWith('<')) {
        throw new Error('HTML returned instead of JSON authentication token.');
      }
      const authData = JSON.parse(text);
      if (authData.localMode || !authData.signature) {
        throw new Error('Local fallback');
      }
      const { signature, expire, token, publicKey } = authData;
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileName', file.name || `media_${Date.now()}`);
      formData.append('publicKey', publicKey);
      formData.append('signature', signature);
      formData.append('expire', expire.toString());
      formData.append('token', token);
      formData.append('folder', '/social_copilot');

      const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) throw new Error('CDN registration failure.');
      const uploadData = await uploadRes.json();
      return uploadData.url;
    } catch {
      // Fallback uploader
      const serverFormData = new FormData();
      serverFormData.append('file', file);

      const serverRes = await fetch('/api/media/upload', {
        method: 'POST',
        body: serverFormData,
      });

      if (!serverRes.ok) throw new Error('Secure backend upload failure.');
      const serverData = await serverRes.json();
      return serverData.url || serverData.mediaUrl;
    }
  };

  const handleMediaReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMedia(true);
    const toastId = toast.loading('Uploading replacement media...');
    try {
      const url = await uploadToImageKit(file);
      setEditMediaUrl(url);
      
      const fileType = file.type;
      if (fileType.startsWith('video/')) {
        setEditPostType('video_post');
        toast.success('Replacement video uploaded successfully!', { id: toastId });
      } else {
        setEditPostType('image_post');
        toast.success('Replacement image uploaded successfully!', { id: toastId });
      }
    } catch (err: any) {
      console.error('[Media edit replace error]', err);
      toast.error('Failed to upload replacement file. Using local fallback.', { id: toastId });
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingPost || !onUpdatePost) return;
    setIsSavingEdit(true);
    try {
      // Patch local record details and associated social target rels
      const response = await fetch(`/api/posts/${editingPost.id}?userId=${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: editContent,
          platforms: editPlatforms,
          mediaUrl: editMediaUrl,
          postType: editPostType,
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || 'Server failed to update editorial content.');
      }

      await onUpdatePost(editingPost.id, {
        content: editContent,
        platforms: editPlatforms,
        mediaUrl: editMediaUrl,
        postType: editPostType,
      });
      toast.success('Post changes updated successfully!');
      setEditingPost(null);
    } catch (e: any) {
      console.error('[PostsPage] Failed to save edits:', e);
      toast.error(e.message || 'Failed to preserve updated post changes.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const toggleEditPlatform = (platform: string) => {
    if (editPlatforms.includes(platform)) {
      setEditPlatforms(editPlatforms.filter(p => p !== platform));
    } else {
      setEditPlatforms([...editPlatforms, platform]);
    }
  };

  // Launch Reschedule pre-filed with old date
  const handleOpenReschedule = (post: Post) => {
    setReschedulingPost(post);
    setRescheduleError(null);
    if (post.scheduledTime) {
      const parts = post.scheduledTime.split('T');
      setRescheduleDate(parts[0] || todayKHIStr);
      setRescheduleTime(parts[1] ? parts[1].substring(0, 5) : '10:00');
    } else {
      setRescheduleDate(todayKHIStr);
      setRescheduleTime('10:00');
    }
  };

  const handleSaveReschedule = async () => {
    if (!reschedulingPost || !onUpdatePost) return;
    
    // Strict standard calendar validation of dates
    const targetDate = fromZonedTime(`${rescheduleDate}T${rescheduleTime}:00`, 'Asia/Karachi');
    const now = new Date();
    
    if (targetDate.getTime() <= now.getTime()) {
      setRescheduleError('Strict constraint failed: You cannot reschedule a post to a past date or time. Please pick a future slot.');
      return;
    }

    setIsSavingReschedule(true);
    try {
      const response = await fetch(`/api/posts/${reschedulingPost.id}?userId=${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          scheduledTime: targetDate.toISOString()
        })
      });

      if (!response.ok) {
        const errorJson = await response.json();
        throw new Error(errorJson.error || 'Server rejected scheduling slot modification.');
      }

      await onUpdatePost(reschedulingPost.id, {
        scheduledTime: targetDate.toISOString(),
        status: 'scheduled'
      });
      setReschedulingPost(null);
    } catch (err: any) {
      setRescheduleError(err?.message || 'Database execution declined.');
    } finally {
      setIsSavingReschedule(false);
    }
  };

  // Safe local-only DB deletion confirmation dialog controller
  const handleOpenDelete = (id: string) => {
    setDeletingPostId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deletingPostId || !onDeletePost) return;
    setIsSavingDelete(true);
    try {
      await onDeletePost(deletingPostId);
      setDeletingPostId(null);
    } catch (e) {
      console.error('[PostsPage] Failed to remove local campaign:', e);
    } finally {
      setIsSavingDelete(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in text-slate-900 dark:text-slate-100 pb-12 select-none" id="all-posts-page-wrapper">
      
      {/* 1. Page Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-3 border-b border-slate-150/50 dark:border-white/5 font-sans">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="font-display font-black text-2xl sm:text-3xl text-slate-950 dark:text-white">All Campaigns</h2>
            <span className="bg-slate-200/55 dark:bg-white/5 border border-slate-200 dark:border-white/5 text-slate-700 dark:text-zinc-350 text-xs font-mono font-black px-2.5 py-0.5 rounded-lg leading-none">
              {posts.length} Total
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Browse and manage all drafts, failed notifications, and published campaigns in a unified matrix.
          </p>
        </div>

        {/* View Header toggle switches between pages */}
        <div className="flex items-center self-start md:self-auto space-x-1.5 bg-slate-100/90 dark:bg-[#111114] border border-slate-205 dark:border-white/5 p-1 rounded-2xl">
          <button
            onClick={() => onTabChange && onTabChange('calendar')}
            className="px-3 sm:px-4 py-2 rounded-xl text-xs font-black text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer whitespace-nowrap"
          >
            Calendar View
          </button>
          <button
            onClick={() => onTabChange && onTabChange('posts')}
            className="px-3 sm:px-4 py-2 rounded-xl text-xs font-black bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs border border-slate-200/40 dark:border-white/5 cursor-pointer whitespace-nowrap"
          >
            Tabular Posts
          </button>
        </div>
      </div>

      {/* 2. Filters & Actions Row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 sm:gap-4 min-w-0">
        
        {/* Underlined filter tabs */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">
          <FilterTabs
            tabs={filterTabsConfig}
            activeTab={activeFilter}
            onTabChange={handleFilterChange}
            className="shrink-0"
          />
        </div>

        {/* Search & Sort Controls row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full xl:w-auto min-w-0">
          {/* Text search input */}
          <div className="relative flex-1 sm:w-60 min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search captions, platforms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-[#0c0c0e]/80 border border-slate-201 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2 text-xs font-black placeholder-slate-400 text-slate-800 dark:text-white outline-none focus:border-violet-500 dark:focus:border-violet-500 transition shadow-3xs"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-start space-x-2 shrink-0">
            {/* Sort selector */}
            <div className="flex items-center space-x-1.5 p-1 bg-slate-100/80 dark:bg-[#111114] border border-slate-205 dark:border-white/5 rounded-2xl select-none text-xs font-bold">
              <button
                onClick={() => setSortBy(sortBy === 'date-desc' ? 'date-asc' : 'date-desc')}
                className="px-3 sm:px-3.5 py-1.5 hover:bg-white dark:hover:bg-zinc-800 rounded-lg text-slate-700 dark:text-zinc-350 hover:text-slate-900 dark:hover:text-white transition flex items-center space-x-2 cursor-pointer shadow-3xs hover:border whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span className="font-sans font-black">{sortBy === 'date-desc' ? 'Newest First' : 'Oldest First'}</span>
              </button>
            </div>

            {/* Layout switch: grid vs list */}
            <ViewToggle view={viewType} onChange={setViewType} />
          </div>
        </div>

      </div>

      {/* 3. Main content stage */}
      <div className="relative min-h-[350px]" id="posts-content-render-stage">
        <AnimatePresence mode="wait">
          
          {isLoading ? (
            // Simulated loading skeletons
            <motion.div
              key="loading-skeletons"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {[1, 2, 3, 4].map((mockId) => (
                <div 
                  key={mockId} 
                  className="bg-white/40 dark:bg-white/2 border border-slate-200 dark:border-white/5 rounded-2xl p-4 space-y-4 animate-pulse h-64 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-16 h-7 bg-slate-200 dark:bg-zinc-800 rounded-lg" />
                      <div className="w-20 h-6 bg-slate-200 dark:bg-zinc-805 rounded-md" />
                    </div>
                    <div className="w-full h-24 bg-slate-100 dark:bg-zinc-850 rounded-xl" />
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="w-28 h-4 bg-slate-200 dark:bg-zinc-800 rounded-md" />
                    <div className="w-7 h-7 bg-slate-200 dark:bg-zinc-800 rounded-full" />
                  </div>
                </div>
              ))}
            </motion.div>
          ) : sortedPosts.length === 0 ? (
            // Empty state placeholder
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-20 flex flex-col items-center justify-center text-center max-w-sm mx-auto font-sans"
              id="posts-empty-state-card"
            >
              <div className="w-16 h-16 rounded-3xl bg-slate-50 dark:bg-zinc-900 border border-slate-201 dark:border-white/5 flex items-center justify-center shadow-lg mb-5 text-slate-400">
                <FolderOpen className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-black font-display text-slate-900 dark:text-white">No social posts found</h3>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-2">
                We couldn't pull any files matching your filter criteria. Create a post draft or try clearing your active query filters.
              </p>
              
              <button 
                onClick={() => onTabChange && onTabChange('compose')}
                className="mt-6 px-4 py-2.5 rounded-xl text-xs font-black text-white bg-violet-605 hover:bg-violet-700 shadow-md shadow-violet-500/10 flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Post</span>
              </button>
            </motion.div>
          ) : viewType === 'grid' ? (
            // Grid View Content layout
            <motion.div
              key="grid-layout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {sortedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onDelete={handleOpenDelete}
                  onEdit={handleOpenEdit}
                  onReschedule={handleOpenReschedule}
                  onViewDetails={(p) => setViewingPostDetail(p)}
                />
              ))}
            </motion.div>
          ) : (
            // List View Content layout (Flat table)
            <motion.div
              key="list-layout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white dark:bg-[#0a0a0c] border border-slate-200/50 dark:border-white/5 rounded-3xl overflow-hidden shadow-xs"
            >
              <div className="overflow-x-auto min-w-full">
                <table className="w-full text-left font-sans text-xs select-none">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-white/2 border-b border-slate-100 dark:border-white/0 flex-col font-black uppercase text-[9.5px] text-slate-400 tracking-wider font-mono">
                      <th className="p-4 w-4/12">Content Text Copy</th>
                      <th className="p-4 w-2/12 text-center">Channels</th>
                      <th className="p-4 w-2/12">Status</th>
                      <th className="p-4 w-2/12">Scheduled Date</th>
                      <th className="p-4 w-2/12 text-center text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/3 text-slate-700 dark:text-zinc-350">
                    {sortedPosts.map((post) => {
                      const displayDate = post.scheduledTime 
                        ? new Date(post.scheduledTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : 'As-Needed';
                      return (
                        <tr 
                          key={post.id}
                          onClick={() => setViewingPostDetail(post)}
                          className="hover:bg-slate-50/60 dark:hover:bg-white/2 transition duration-150 cursor-pointer"
                        >
                          {/* Content block */}
                          <td className="p-4 align-top">
                            <div className="flex items-start space-x-3">
                              {post.mediaUrl && (
                                <div className="w-10 h-10 rounded-lg shrink-0 overflow-hidden border dark:border-white/5 bg-black">
                                  {post.mediaUrl.match(/\.(mp4|webm|onv|mov|m4v)$/i) || ['video', 'reel', 'short'].includes(post.postType || '') ? (
                                    <div className="w-full h-full flex items-center justify-center bg-zinc-950">
                                      <Play className="w-3.5 h-3.5 text-white fill-white shrink-0" />
                                    </div>
                                  ) : (
                                    <img 
                                      src={post.mediaUrl} 
                                      alt="" 
                                      className="w-full h-full object-cover" 
                                      referrerPolicy="no-referrer"
                                    />
                                  )}
                                </div>
                              )}
                              <p className="line-clamp-2 leading-relaxed text-xs">
                                {post.content}
                              </p>
                            </div>
                          </td>

                          {/* Platforms Target channels */}
                          <td className="p-4 align-top text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center -space-x-1">
                              {post.platforms.filter(plat => plat !== 'twitter').map((platform) => {
                                return (
                                  <span 
                                    key={platform} 
                                    className="w-6.5 h-6.5 rounded-lg border dark:border-white/5 bg-white dark:bg-zinc-900 flex items-center justify-center scale-90"
                                  >
                                    {getPlatformIcon(platform)}
                                  </span>
                                );
                              })}
                            </div>
                          </td>

                          {/* Status Badge column */}
                          <td className="p-4 align-top">
                            <StatusBadge status={post.status} />
                          </td>

                          {/* Scheduled Date Column */}
                          <td className="p-4 align-top font-mono font-bold text-[11px] text-slate-500 dark:text-zinc-400">
                            {displayDate}
                          </td>

                          {/* Flat Row Action Buttons block */}
                          <td className="p-4 align-top text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end space-x-1">
                              <button
                                onClick={() => handleOpenEdit(post)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-850 transition cursor-pointer"
                                title="Edit Post Copy"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {post.status !== 'published' && (
                                <button
                                  onClick={() => handleOpenReschedule(post)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-viewport hover:bg-slate-100 dark:hover:bg-zinc-850 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                                  title="Reschedule"
                                >
                                  <Calendar className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleOpenDelete(post.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition cursor-pointer"
                                title="Remove Scheduled Block"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* MODALS ENGINES */}
      
      {/* 1. VIEW DRILLDOWN DETAILS MODAL */}
      <AnimatePresence>
        {viewingPostDetail && (
          <PostDetailModal
            post={viewingPostDetail}
            onClose={() => setViewingPostDetail(null)}
            userId={userId}
          />
        )}
      </AnimatePresence>

      {/* 2. EDIT POST MODAL */}
      <AnimatePresence>
        {editingPost && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 select-none">
            <div className="fixed inset-0" onClick={() => setEditingPost(null)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg max-h-[92dvh] overflow-y-auto p-4 sm:p-5 relative z-10 space-y-4"
            >
              <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-white/5">
                <h3 className="font-display font-black text-sm text-slate-950 dark:text-white uppercase tracking-wider">
                  Edit Campaign Copy
                </h3>
                <button onClick={() => setEditingPost(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 text-xs font-sans">
                {/* Content Block */}
                <div className="space-y-1.5">
                  <label className="font-black text-slate-400 uppercase tracking-widest block font-mono text-[9px]">
                    Main content & copy
                  </label>
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={6}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl p-3 outline-none text-slate-800 dark:text-zinc-200 focus:border-violet-500 transition"
                  />
                </div>

                {/* Platforms choice */}
                <div className="space-y-1.5">
                  <label className="font-black text-slate-400 uppercase tracking-widest block font-mono text-[9px]">
                    Selected platforms
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin'].map((plat) => {
                      const isSelected = editPlatforms.includes(plat);
                      return (
                        <button
                          key={plat}
                          onClick={() => toggleEditPlatform(plat)}
                          className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold transition capitalize cursor-pointer ${
                            isSelected 
                              ? 'bg-violet-600/10 border-violet-500 text-violet-605 font-black' 
                              : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-350'
                          }`}
                        >
                          {getPlatformIcon(plat)}
                          <span>{plat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Media Replacement Block */}
                <div className="space-y-1.5 pt-1">
                  <label className="font-black text-slate-400 uppercase tracking-widest block font-mono text-[9px]">
                    Campaign Media Attachment
                  </label>
                  
                  {editMediaUrl ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900 group max-h-[140px] flex items-center justify-center p-2">
                      {editPostType.includes('video') || editMediaUrl.endsWith('.mp4') || editMediaUrl.endsWith('.mov') ? (
                        <video 
                          src={editMediaUrl} 
                          controls
                          className="max-h-[120px] object-contain rounded-lg"
                        />
                      ) : (
                        <img 
                          src={editMediaUrl} 
                          alt="Campaign thumbnail" 
                          referrerPolicy="no-referrer"
                          className="max-h-[120px] object-contain rounded-lg text-xs"
                        />
                      )}
                      
                      <button
                        type="button"
                        onClick={() => {
                          setEditMediaUrl(null);
                          setEditPostType('text_post');
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-black/90 text-white transition shadow opacity-0 group-hover:opacity-100 cursor-pointer animate-fade-in"
                        title="Remove attachment"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-200 dark:border-white/10 rounded-xl p-4 text-center bg-slate-50/50 dark:bg-zinc-900/30 hover:bg-slate-50 dark:hover:bg-zinc-900/50 transition cursor-pointer relative">
                      <input 
                        type="file" 
                        accept="image/*,video/*"
                        onChange={handleMediaReplace}
                        disabled={isUploadingMedia}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                      />
                      <div className="flex flex-col items-center justify-center space-y-1 text-slate-400">
                        {isUploadingMedia ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
                            <span className="text-[10px] font-bold text-violet-500">Uploading new asset...</span>
                          </>
                        ) : (
                          <>
                            <PlusCircle className="w-5 h-5 text-slate-350" />
                            <span className="text-[10px] font-black">Upload image/video asset</span>
                            <span className="text-[8.5px] text-slate-400">Directly replaces existing media attachment</span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  onClick={() => setEditingPost(null)}
                  className="px-4 py-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl text-xs font-bold text-slate-500 dark:text-zinc-400 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={isSavingEdit || editContent.trim() === '' || editPlatforms.length === 0}
                  className="px-4 py-2 bg-violet-600 text-white font-black rounded-xl text-xs shadow-md shadow-violet-500/15 hover:bg-violet-700 transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
      </AnimatePresence>

      {/* 3. RESCHEDULE CAMPAIGN MODAL */}
      <AnimatePresence>
        {reschedulingPost && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 select-none">
            <div className="fixed inset-0" onClick={() => setReschedulingPost(null)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#09090b] border border-slate-205 dark:border-white/10 rounded-2xl w-full max-w-sm max-h-[92dvh] overflow-y-auto p-4 sm:p-5 relative z-10 space-y-4 font-sans"
            >
              <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-white/5">
                <h3 className="font-display font-black text-sm text-slate-950 dark:text-white uppercase tracking-wider">
                  Reschedule Social Slot
                </h3>
                <button onClick={() => setReschedulingPost(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Error block with red warning */}
              {rescheduleError && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-red-500/10 border border-red-500/20 text-red-550 dark:text-red-400 rounded-xl flex items-start space-x-2 text-[11px] leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{rescheduleError}</span>
                </motion.div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1.5">
                  <label className="font-black text-slate-400 uppercase tracking-widest block font-mono text-[9px]">
                    Release date
                  </label>
                  <input
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => {
                      setRescheduleDate(e.target.value);
                      setRescheduleError(null);
                    }}
                    min={todayKHIStr}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl p-2.5 outline-none text-slate-800 dark:text-zinc-200 focus:border-violet-500 transition"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-black text-slate-400 uppercase tracking-widest block font-mono text-[9px]">
                    Hour / Minutes
                  </label>
                  <input
                    type="time"
                    value={rescheduleTime}
                    onChange={(e) => {
                      setRescheduleTime(e.target.value);
                      setRescheduleError(null);
                    }}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl p-2.5 outline-none text-slate-800 dark:text-zinc-200 focus:border-violet-500 transition"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  onClick={() => setReschedulingPost(null)}
                  className="px-4 py-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl text-xs font-bold text-slate-550 dark:text-zinc-400 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveReschedule}
                  disabled={isSavingReschedule || rescheduleDate === ''}
                  className="px-4 py-2 bg-gradient-to-r from-violet-605 to-indigo-600 text-white font-black rounded-xl text-xs shadow-md shadow-violet-500/15 hover:shadow-lg transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingReschedule && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Apply Reschedule</span>
                </button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
      </AnimatePresence>

      {/* 4. LOCAL-ONLY DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deletingPostId && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 select-none">
            <div className="fixed inset-0" onClick={() => setDeletingPostId(null)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#09090b] border border-slate-205 dark:border-white/10 rounded-2xl w-full max-w-sm max-h-[92dvh] overflow-y-auto p-4 sm:p-5 relative z-10 space-y-4 font-sans"
            >
              <div className="space-y-2 text-center py-2">
                <span className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-3">
                  <Trash2 className="w-6 h-6 text-red-500" />
                </span>
                <h3 className="font-display font-black text-sm text-slate-950 dark:text-white uppercase tracking-wider">
                  Remove Social block?
                </h3>
                <p className="text-[11px] text-slate-500 leading-relaxed text-slate-550 dark:text-zinc-400">
                  Are you sure you want to delete this post? This operation will remove the scheduled record from our Neon database. 
                  <span className="block font-bold text-red-550 dark:text-red-400 mt-2 font-mono uppercase tracking-wider text-[10px]">
                    STRICT CONSTRAINT: The live published post on social channels will remain intact.
                  </span>
                </p>
              </div>

              <div className="flex items-center space-x-2 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  onClick={() => setDeletingPostId(null)}
                  className="w-1/2 py-2 hover:bg-slate-100 dark:hover:bg-white/5 border dark:border-white/5 rounded-xl text-xs font-bold text-slate-500 dark:text-zinc-400 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isSavingDelete}
                  className="w-1/2 py-2 bg-red-650 text-white font-black rounded-xl text-xs shadow-md shadow-red-500/15 hover:bg-red-700 transition flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50 border border-red-700"
                >
                  {isSavingDelete && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Deauthorize & Delete</span>
                </button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
      </AnimatePresence>

    </div>
  );
}
