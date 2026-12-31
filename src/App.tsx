import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import DashboardShell from './components/DashboardShell';
import BillingTab from './components/BillingTab';
import AnalyticsDashboardPage from './app/(dashboard)/page';
import CalendarPage from './app/(dashboard)/calendar/page';
import PostsPage from './app/(dashboard)/posts/page';
import ComposePage from './app/(dashboard)/compose/page';
import AutoReplyPage from './app/(dashboard)/auto-reply/page';
import SocialAccountsPage from './app/(dashboard)/accounts/page';
import WorkspaceSettingsPage from './app/(dashboard)/settings/page';
import { useSafeUser } from './lib/clerk-bridge';
import { DashboardTab, NotificationItem, PageView, Post } from './types';

interface LocalSessionUser {
  id: string;
  email: string;
  name: string;
  plan: 'free' | 'premium';
}

const STORAGE_USER_KEY = 'social_copilot_user';
const STORAGE_THEME_KEY = 'social_copilot_theme';
const AUTH_FRESH_KEY = 'sc_fresh_auth';
const AUTH_VERIFIED_KEY = 'sc_verified_uid';
const HAS_CLERK_KEY = Boolean(
  (import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY ||
    (import.meta as any).env?.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
);

function mapDbPostToUi(raw: any): Post {
  const targets = Array.isArray(raw.targets)
    ? raw.targets.map((t: any) => t.platform).filter(Boolean)
    : Array.isArray(raw.platforms)
      ? raw.platforms
      : [];

  return {
    id: String(raw.id),
    content: raw.content || '',
    platforms: targets,
    status: raw.status || 'draft',
    scheduledTime: raw.scheduledAt || raw.scheduledTime || raw.publishedAt || undefined,
    mediaUrl: raw.mediaUrl || undefined,
    postType: raw.postType || undefined,
    videoDuration: raw.videoDuration ?? null,
    metadataJson: raw.metadataJson ?? null,
    engagement: raw.engagement || undefined,
  };
}

export function App() {
  const {
    user: clerkUser,
    isLoaded: clerkLoaded,
    isSignedIn: clerkSignedIn,
    signOut: clerkSignOut,
    getToken: getClerkToken,
  } = useSafeUser();
  const verifiedUidRef = useRef<string | null>(null);
  const [isVerifyingAuth, setIsVerifyingAuth] = useState(false);
  const [authVerified, setAuthVerified] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'dark';
  });

  const [localUser, setLocalUser] = useState<LocalSessionUser | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [currentView, setCurrentView] = useState<PageView>(() => {
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    if (path.startsWith('/sign-in') || path.startsWith('/sso-callback')) return 'signin';
    if (path.startsWith('/sign-up')) return 'signup';
    if (path.startsWith('/dashboard')) return 'dashboard';
    return 'landing';
  });

  const [activeTab, setActiveTab] = useState<DashboardTab>(() => {
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    if (path.includes('/accounts')) return 'accounts';
    if (path.includes('/calendar')) return 'calendar';
    if (path.includes('/posts')) return 'posts';
    if (path.includes('/compose')) return 'compose';
    if (path.includes('/auto-reply')) return 'autoreply';
    if (path.includes('/settings')) return 'settings';
    if (path.includes('/billing')) return 'billing';
    return 'overview';
  });

  const [posts, setPosts] = useState<Post[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'welcome-1',
      title: 'Welcome to Social Copilot',
      description: 'Connect your social channels under Accounts to start publishing and auto-replying.',
      timestamp: 'Just now',
      type: 'info',
      read: false,
    },
  ]);

  // Strictly trust real Clerk session when Clerk is configured (never fall back to stale localStorage!)
  const activeUser: LocalSessionUser | null = HAS_CLERK_KEY
    ? clerkSignedIn && clerkUser
      ? {
          id: clerkUser.id,
          email: clerkUser.emailAddresses?.[0]?.emailAddress || '',
          name: clerkUser.fullName || clerkUser.firstName || clerkUser.username || 'Copilot User',
          plan: localUser?.plan || 'free',
        }
      : null
    : localUser;

  const userId = activeUser?.id || '';

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {}
  }, [theme]);

  const handleNavigate = useCallback((view: PageView) => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      const routeMap: Record<PageView, string> = {
        landing: '/',
        signin: '/sign-in',
        signup: '/sign-up',
        dashboard: '/dashboard',
      };
      window.history.replaceState({}, '', routeMap[view]);
    }
  }, []);

  // Guard routes & clear stale storage whenever Clerk reports signed-out
  useEffect(() => {
    if (!HAS_CLERK_KEY || !clerkLoaded) return;

    if (!clerkSignedIn || !clerkUser) {
      verifiedUidRef.current = null;
      setAuthVerified(false);
      setIsVerifyingAuth(false);
      try {
        localStorage.removeItem(STORAGE_USER_KEY);
        localStorage.removeItem(AUTH_VERIFIED_KEY);
      } catch {}
      if (currentView === 'dashboard') {
        handleNavigate('signin');
      }
      return;
    }

    // Already verified this exact user in memory during this session
    if (verifiedUidRef.current === clerkUser.id) {
      if (currentView === 'signin' || currentView === 'signup') {
        handleNavigate('dashboard');
      }
      return;
    }

    let cancelled = false;
    const verifyAndSync = async () => {
      setIsVerifyingAuth(true);
      try {
        const token = await getClerkToken();
        if (!token || cancelled) {
          setIsVerifyingAuth(false);
          return;
        }

        let isFreshAuth = false;
        try {
          const freshFlag = localStorage.getItem(AUTH_FRESH_KEY) === '1';
          const alreadyVerifiedThisUser = localStorage.getItem(AUTH_VERIFIED_KEY) === clerkUser.id;
          const cameFromClerk =
            (typeof document !== 'undefined' && document.referrer.includes('clerk')) ||
            (typeof window !== 'undefined' && window.location.search.includes('__clerk'));
          const createdRecently = Boolean(
            clerkUser.createdAt &&
              Date.now() - new Date(clerkUser.createdAt).getTime() < 5 * 60 * 1000,
          );
          // Sync to Neon DB on fresh login/signup, OAuth callback, or when this browser hasn't verified this user yet
          isFreshAuth =
            freshFlag ||
            !alreadyVerifiedThisUser ||
            cameFromClerk ||
            createdRecently ||
            currentView === 'signin' ||
            currentView === 'signup';
        } catch {
          isFreshAuth = true;
        }

        const endpoint = isFreshAuth ? '/api/auth/clerk-sync' : '/api/auth/clerk-status';
        const res = await fetch(endpoint, {
          method: isFreshAuth ? 'POST' : 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (cancelled) return;

        if (res.ok) {
          const payload = await res.json().catch(() => ({}));
          if (payload?.success && payload?.valid !== false) {
            verifiedUidRef.current = clerkUser.id;
            setAuthVerified(true);
            try {
              localStorage.removeItem(AUTH_FRESH_KEY);
              localStorage.setItem(AUTH_VERIFIED_KEY, clerkUser.id);
            } catch {}
            if (currentView === 'signin' || currentView === 'signup') {
              handleNavigate('dashboard');
            }
          }
        } else if (res.status === 401) {
          const errPayload = await res.json().catch(() => ({}));
          const reason = errPayload?.reason || 'session_invalid';
          console.warn('[Auth Guard] Rejecting stale/deleted session:', reason);
          verifiedUidRef.current = null;
          setAuthVerified(false);
          setLocalUser(null);
          try {
            localStorage.removeItem(STORAGE_USER_KEY);
            localStorage.removeItem(AUTH_FRESH_KEY);
            localStorage.removeItem(AUTH_VERIFIED_KEY);
          } catch {}
          await clerkSignOut();
          toast.error(
            reason === 'deleted_in_db'
              ? 'Your account was removed from the database. Please sign up again.'
              : reason === 'deleted_in_clerk'
                ? 'Your account no longer exists. Please create a new account.'
                : 'Your session is no longer active. Please sign in again.',
          );
          handleNavigate(reason === 'deleted_in_db' ? 'signup' : 'signin');
        } else {
          // Transient 5xx / key-mismatch / network hiccup: don't kick out valid users in a loop
          console.warn('[Auth Guard] Verification returned non-401 status:', res.status);
          verifiedUidRef.current = clerkUser.id;
          setAuthVerified(true);
          if (currentView === 'signin' || currentView === 'signup') {
            handleNavigate('dashboard');
          }
        }
      } catch (err) {
        console.warn('[Auth Guard] Verification skipped due to network error:', err);
        verifiedUidRef.current = clerkUser.id;
        setAuthVerified(true);
      } finally {
        if (!cancelled) setIsVerifyingAuth(false);
      }
    };

    verifyAndSync();
    return () => {
      cancelled = true;
    };
  }, [clerkLoaded, clerkSignedIn, clerkUser, currentView, getClerkToken, clerkSignOut, handleNavigate]);

  const fetchPosts = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch(`/api/dashboard/posts?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) return;
      const payload = await res.json();
      if (payload.success && Array.isArray(payload.data)) {
        setPosts(payload.data.map(mapDbPostToUi));
      }
    } catch (err) {
      console.warn('[App] Could not load posts from backend yet:', err);
    }
  }, [userId]);

  useEffect(() => {
    if (currentView === 'dashboard' && userId && (!HAS_CLERK_KEY || authVerified)) {
      fetchPosts();
    }
  }, [currentView, fetchPosts, userId, authVerified]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleTabChange = (tab: DashboardTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const pathMap: Record<DashboardTab, string> = {
        overview: '/dashboard',
        calendar: '/dashboard/calendar',
        posts: '/dashboard/posts',
        compose: '/dashboard/compose',
        autoreply: '/dashboard/auto-reply',
        accounts: '/dashboard/accounts',
        billing: '/dashboard/billing',
        settings: '/dashboard/settings',
      };
      window.history.replaceState({}, '', pathMap[tab]);
    }
  };

  const handleLoginSuccess = (email: string, name: string) => {
    const newUser: LocalSessionUser = {
      id: 'user_dev',
      email,
      name,
      plan: 'free',
    };
    setLocalUser(newUser);
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(newUser));
    } catch {}
    handleNavigate('dashboard');
    toast.success(`Welcome back, ${name}!`);
  };

  const handleLogout = async () => {
    verifiedUidRef.current = null;
    setAuthVerified(false);
    setLocalUser(null);
    setPosts([]);
    try {
      localStorage.removeItem(STORAGE_USER_KEY);
      localStorage.removeItem(AUTH_FRESH_KEY);
      localStorage.removeItem(AUTH_VERIFIED_KEY);
    } catch {}
    if (HAS_CLERK_KEY) {
      await clerkSignOut();
    }
    handleNavigate('landing');
    toast.success('Signed out successfully.');
  };

  const handleCreatePostWithDate = (dateStr: string) => {
    try {
      sessionStorage.setItem(
        'social-copilot-compose-init',
        JSON.stringify({ isScheduled: true, date: dateStr, time: '10:00' }),
      );
    } catch {}
    handleTabChange('compose');
  };

  const handleDeletePost = async (id: string) => {
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(id)}?userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        toast.success('Post deleted successfully.');
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Failed to delete post.');
      }
    } catch {
      toast.error('Network error while deleting post.');
    }
  };

  const handleUpdatePost = async (id: string, updatedData: Partial<Post>) => {
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(id)}?userId=${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: updatedData.content,
          platforms: updatedData.platforms,
          scheduledAt: updatedData.scheduledTime,
          mediaUrl: updatedData.mediaUrl,
          postType: updatedData.postType,
          status: updatedData.status,
        }),
      });
      if (res.ok) {
        await fetchPosts();
      }
    } catch (err) {
      console.error('[App] Failed updating post:', err);
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const renderDashboardContent = () => {
    switch (activeTab) {
      case 'overview':
        return <AnalyticsDashboardPage onTabChange={handleTabChange} />;
      case 'calendar':
        return (
          <CalendarPage
            posts={posts}
            onTabChange={handleTabChange}
            onCreatePostWithDate={handleCreatePostWithDate}
            onDeletePost={handleDeletePost}
            onUpdatePost={handleUpdatePost}
          />
        );
      case 'posts':
        return (
          <PostsPage
            posts={posts}
            onTabChange={handleTabChange}
            onDeletePost={handleDeletePost}
            onUpdatePost={handleUpdatePost}
            userId={userId}
          />
        );
      case 'compose':
        return <ComposePage />;
      case 'autoreply':
        return <AutoReplyPage />;
      case 'accounts':
        return <SocialAccountsPage />;
      case 'billing':
        return (
          <BillingTab
            userPlan={activeUser?.plan || 'free'}
            onUpgradePlan={() => {
              const updated = { ...(activeUser || { id: 'user_dev', email: 'dev@local.copilot', name: 'Copilot User' }), plan: 'premium' as const };
              setLocalUser(updated);
              try {
                localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updated));
              } catch {}
              toast.success('Premium plan activated for this workspace.');
            }}
            onDowngradePlan={() => {
              const updated = { ...(activeUser || { id: 'user_dev', email: 'dev@local.copilot', name: 'Copilot User' }), plan: 'free' as const };
              setLocalUser(updated);
              try {
                localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updated));
              } catch {}
              toast.info('Switched back to Free Sandbox tier.');
            }}
          />
        );
      case 'settings':
        return <WorkspaceSettingsPage />;
      default:
        return <AnalyticsDashboardPage onTabChange={handleTabChange} />;
    }
  };

  return (
    <>
      <Toaster position="top-right" richColors theme={theme} />
      {currentView === 'landing' && (
        <LandingPage onNavigate={handleNavigate} theme={theme} toggleTheme={toggleTheme} />
      )}
      {(currentView === 'signin' || currentView === 'signup') && (
        <AuthPage
          initialMode={currentView}
          onNavigate={handleNavigate}
          onLoginSuccess={handleLoginSuccess}
          isClerk={HAS_CLERK_KEY}
        />
      )}
      {currentView === 'dashboard' &&
        (HAS_CLERK_KEY && (!clerkLoaded || (clerkSignedIn && isVerifyingAuth && !authVerified)) ? (
          <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050505] text-slate-500 dark:text-slate-400">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
              <span className="text-xs font-medium">Verifying your session...</span>
            </div>
          </div>
        ) : (
          <DashboardShell
            activeTab={activeTab}
            onTabChange={handleTabChange}
            theme={theme}
            toggleTheme={toggleTheme}
            user={activeUser}
            onLogout={handleLogout}
            onCreatePostClick={() => handleTabChange('compose')}
            notifications={notifications}
            onMarkNotificationRead={handleMarkNotificationRead}
          >
            {renderDashboardContent()}
          </DashboardShell>
        ))}
    </>
  );
}

export default App;
