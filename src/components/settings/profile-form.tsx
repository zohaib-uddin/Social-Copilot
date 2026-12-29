import React, { useState, useEffect } from 'react';
import { useSafeUser } from '../../lib/clerk-bridge';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, CheckCircle, AlertCircle, Loader2, Mail, UserCheck, Smile } from 'lucide-react';
import { toast } from 'sonner';

export default function ProfileForm() {
  const { user, isLoaded } = useSafeUser();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Administrator');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Synchronize Clerk values to component state variables on load
  useEffect(() => {
    if (isLoaded && user) {
      setName(user.fullName || '');
      setUsername(user.username || '');
      const userEmail = user.emailAddresses[0]?.emailAddress || '';
      setEmail(userEmail);

      // Extract custom metadata or default assignment
      const originalRole = (user.publicMetadata?.role as string) || 'Administrator';
      setRole(originalRole);

      // Generate colorful initial avatar backup if Clerk avatar is null
      const initials = user.fullName || userEmail.charAt(0) || 'U';
      const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=7c3aed&color=fff&bold=true`;
      setAvatarUrl(user.imageUrl || fallbackUrl);
    }
  }, [user, isLoaded]);

  if (!isLoaded) {
    return (
      <div className="bg-white dark:bg-[#0c0c0e]/40 border border-slate-200 dark:border-white/5 rounded-3xl p-8 flex flex-col items-center justify-center space-y-3 h-56 animate-pulse">
        <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
        <span className="text-xs text-slate-400">Synchronizing user credentials...</span>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    setSaveSuccess(false);

    // Form boundary constraints
    if (!name.trim()) {
      setValidationError('Full Name cannot be left blank.');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('Committing credentials profile update to session account...');
    try {
      if (user) {
        const nameParts = name.trim().split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';

        // Safely invoke Clerk client boundaries
        await user.update({
          firstName,
          lastName,
          username: username.trim() || undefined,
        });

        toast.success('Your workspace credentials have been saved successfully!', { id: toastId });
        setSaveSuccess(true);
      }
    } catch (err: any) {
      console.error('[Settings Edit Error]', err);
      const detail = err.errors?.[0]?.message || err.message || 'Validation rejected. Double-check your parameters constraints.';
      setValidationError(detail);
      toast.error(`Update rejected: ${detail}`, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#0c0c0e]/40 border border-slate-200 dark:border-white/5 rounded-3xl p-6 relative select-none">
      <div className="mb-6 pb-4 border-b border-slate-100 dark:border-white/5">
        <h3 className="font-display font-black text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Profile Settings
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
          Configure active Clerk profile workspace and edit account credentials.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile Avatar dynamic renderer */}
        <div className="flex flex-col sm:flex-row items-center sm:space-x-5 gap-3">
          <div className="relative group select-none shrink-0">
            <img
              src={avatarUrl}
              alt="Avatar Workspace"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow-md ring-2 ring-violet-500/10"
            />
            <div className="absolute inset-0 bg-slate-950/45 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-155">
              <Camera className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="text-center sm:text-left space-y-1">
            <h4 className="text-xs font-extrabold text-slate-855 dark:text-zinc-200">Workspace Profile Picture</h4>
            <span className="block text-[10px] text-slate-400">Derived securely from your synchronized sign-in accounts.</span>
          </div>
        </div>

        {/* Dynamic Inputs structure */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Full Name input */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Mercer"
              className="w-full p-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-550 text-slate-850 dark:text-white font-semibold"
              required
            />
          </div>

          {/* Email input (Disabled) */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                disabled
                className="w-full p-2.5 pl-9 text-xs bg-slate-100/50 dark:bg-zinc-950/40 border border-slate-200/40 dark:border-white/5 rounded-xl outline-none text-slate-450 dark:text-zinc-500 font-medium cursor-not-allowed select-none"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-zinc-600">
                <Mail className="w-3.5 h-3.5" />
              </div>
            </div>
            <span className="block text-[9px] text-slate-400 italic">Email cannot be changed</span>
          </div>

          {/* Username input */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              Username
            </label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. alex_mercer"
                className="w-full p-2.5 pl-9 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none focus:border-violet-550 text-slate-850 dark:text-white font-semibold"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Smile className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Role input (Read Only / disabled representation) */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              Access Role
            </label>
            <div className="relative">
              <input
                type="text"
                value={role}
                disabled
                className="w-full p-2.5 pl-9 text-xs bg-slate-100/50 dark:bg-zinc-950/40 border border-slate-200/40 dark:border-white/5 rounded-xl outline-none text-slate-450 dark:text-zinc-500 font-semibold cursor-not-allowed select-none"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        {/* Validation Errors & Feedbacks */}
        <AnimatePresence mode="popLayout">
          {validationError && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="p-3 bg-red-50/70 border border-red-150 text-red-700 dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2 font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </motion.div>
          )}

          {saveSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="p-3 bg-emerald-50/75 border border-emerald-150 text-emerald-700 dark:bg-emerald-955/20 dark:border-emerald-900/30 dark:text-emerald-400 rounded-xl text-xs flex items-center space-x-2 font-medium"
            >
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>Profile metrics saved and verified securely with Clerk session credentials.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Button */}
        <div className="border-t border-slate-100 dark:border-white/5 pt-4 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-violet-600 text-white text-xs font-black rounded-xl hover:bg-violet-700 hover:shadow-lg transition cursor-pointer flex items-center space-x-2 disabled:opacity-55"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
