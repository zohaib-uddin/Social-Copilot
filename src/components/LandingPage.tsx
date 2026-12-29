/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowRight, 
  Sparkles, 
  Calendar, 
  MessageSquare, 
  Image as ImageIcon, 
  BarChart4, 
  Layers, 
  Share2, 
  Check, 
  Menu, 
  X, 
  Moon, 
  Sun,
  Play,
  Twitter,
  Linkedin,
  Instagram,
  Facebook,
   HelpCircle,
} from 'lucide-react';
import { PageView } from '../types';

interface LandingPageProps {
  onNavigate: (view: PageView) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export default function LandingPage({ onNavigate, theme, toggleTheme }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } }
  };

  const features = [
    {
      icon: <Calendar className="w-6 h-6 text-violet-600 dark:text-violet-400" />,
      title: 'Smart Scheduling',
      description: 'Plan your posts weeks in advance and let our system publish them at peak engagement times automatically.'
    },
    {
      icon: <MessageSquare className="w-6 h-6 text-fuchsia-600 dark:text-fuchsia-400" />,
      title: 'AI Auto-Reply',
      description: 'Instantly generate context-aware, helpful replies to comments and direct messages using customizable AI tones.'
    },
    {
      icon: <ImageIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />,
      title: 'Media Management',
      description: 'Organize, edit, drafts and optimize your images and videos in one central, easy-to-use cloud asset library.'
    },
    {
      icon: <BarChart4 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
      title: 'Analytics & Insights',
      description: 'Track growth metrics across all channels with clear, unified interactive dashboards and weekly progress reports.'
    },
    {
      icon: <Layers className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
      title: 'Calendar/Posts view',
      description: 'Visualize your entire monthly social schedule at a single glance with our intuitive drag-and-drop workflow.'
    },
    {
      icon: <Share2 className="w-6 h-6 text-rose-600 dark:text-rose-400" />,
      title: 'Multi-Platform Post',
      description: 'Compose content once and syndicate everywhere. Customize spacing, tags, and media variations per account.'
    }
  ];

  const testimonials = [
    {
      stars: 5,
      text: '"Social Copilot has completely transformed how our agency handles socials. The AI features save us literally hours every single day, and the auto-reply feature works flawlessly."',
      author: 'Sarah Jenkins',
      role: 'Marketing Director',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120&h=120',
      initials: 'SJ'
    },
    {
      stars: 5,
      text: '"The multi-platform post scheduler is incredibly smooth. I used to dread logging into five different dashboards just to share a quick update. Now it takes me only two minutes."',
      author: 'David Chen',
      role: 'Content Creator',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120&h=120',
      initials: 'DC'
    },
    {
      stars: 5,
      text: '"Hands down the best scheduling tool I have used. The dashboard layout is gorgeous and clean, and the AI copywriter helps me draft high-impact tweets in seconds."',
      author: 'Emma Thompson',
      role: 'Small Business Owner',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=120&h=120',
      initials: 'ET'
    }
  ];

  const platforms = [
    { name: 'Twitter', color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400' },
    { name: 'LinkedIn', color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' },
    { name: 'Instagram', color: 'bg-pink-50 text-pink-600 dark:bg-pink-950/40 dark:text-pink-400' },
    { name: 'Facebook', color: 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400' },
    { name: 'TikTok', color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
    { name: 'Pinterest', color: 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400' },
    { name: 'YouTube', color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' },
    { name: 'Reddit', color: 'bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400' },
    { name: 'Threads', color: 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 bg-dot-pattern relative overflow-hidden z-10">
      {/* Dynamic Ambient Blobs to make Frosted Glass stand out */}
      <div className="fixed -bottom-44 -left-44 w-[480px] h-[480px] bg-violet-650/15 dark:bg-violet-650/20 blur-[130px] rounded-full pointer-events-none z-0 animate-pulse" />
      <div className="fixed -top-44 -right-44 w-[480px] h-[480px] bg-indigo-650/15 dark:bg-indigo-650/20 blur-[130px] rounded-full pointer-events-none z-0" />

      {/* Navbar */}
      <nav className="sticky top-0 z-50 glass-nav border-b border-slate-150/50 dark:border-white/5 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onNavigate('landing')}>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-md shadow-violet-500/20">
                <Sparkles className="w-5 h-5 text-white animate-pulse" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent">
                Social Copilot
              </span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Features</a>
              <a href="#pricing" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Pricing</a>
              <a href="#testimonials" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Testimonials</a>
            </div>

            <div className="hidden md:flex items-center space-x-4">
              {/* Theme Toggle */}
              <button 
                onClick={toggleTheme}
                id="theme-toggle-landing"
                aria-label="Toggle Theme"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900/60 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button 
                onClick={() => onNavigate('signin')}
                id="landing-signin-btn"
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer"
              >
                Sign In
              </button>
              
              <button 
                onClick={() => onNavigate('signup')}
                id="landing-signup-btn"
                className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-md shadow-violet-500/10 hover:shadow-violet-500/20 transition-all scale-100 hover:scale-102 cursor-pointer"
              >
                Get Started
              </button>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 pt-2 pb-4 space-y-2 shadow-lg"
          >
            <a 
              href="#features" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-violet-600"
            >
              Features
            </a>
            <a 
              href="#pricing" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-violet-600"
            >
              Pricing
            </a>
            <a 
              href="#testimonials" 
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-violet-600"
            >
              Testimonials
            </a>
            <hr className="border-slate-200 dark:border-slate-800 my-2" />
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button 
                onClick={() => { setMobileMenuOpen(false); onNavigate('signin'); }}
                className="w-full py-2 text-center text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
              >
                Sign In
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); onNavigate('signup'); }}
                className="w-full py-2 text-center text-sm font-medium text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl hover:from-violet-700 hover:to-fuchsia-700 cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </motion.div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 overflow-hidden">
        {/* Floating social platform icons surrounding the hero */}
        <div className="absolute top-12 left-[10%] hidden lg:block animate-float-slow opacity-80 z-10">
          <div className="w-12 h-12 rounded-xl bg-pink-500 shadow-lg shadow-pink-500/20 flex items-center justify-center text-white">
            <Instagram className="w-6 h-6" />
          </div>
        </div>
        <div className="absolute top-20 right-[10%] hidden lg:block animate-float-reverse opacity-80 z-10">
          <div className="w-12 h-12 rounded-xl bg-blue-600 shadow-lg shadow-blue-500/20 flex items-center justify-center text-white">
            <Linkedin className="w-6 h-6" />
          </div>
        </div>
        <div className="absolute bottom-20 left-[12%] hidden lg:block animate-float-reverse opacity-80 z-10">
          <div className="w-12 h-12 rounded-xl bg-sky-500 shadow-lg shadow-sky-500/20 flex items-center justify-center text-white">
            <Twitter className="w-6 h-6" />
          </div>
        </div>
        <div className="absolute bottom-12 right-[15%] hidden lg:block animate-float-slow opacity-80 z-10">
          <div className="w-12 h-12 rounded-xl bg-black border border-slate-700 shadow-lg flex items-center justify-center text-white">
            <span className="font-bold text-lg font-display">T</span>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 text-center relative z-20">
          {/* Subtle tag at top */}
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-violet-50 dark:bg-violet-950/40 border border-violet-200/50 dark:border-violet-900/40 text-xs font-semibold text-violet-700 dark:text-violet-300 mb-6 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Social Media Management</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] mb-6"
          >
            Master Your <br />
            <span className="bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-600 dark:from-violet-400 dark:via-purple-400 dark:to-fuchsia-400 bg-clip-text text-transparent">
              Social Platforms
            </span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed font-sans"
          >
            Schedule, analyze, and engage across all your social accounts from one unified dashboard. Let AI generate your replies and optimize your posting schedule to maximize impressions.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 px-4"
          >
            <button
              onClick={() => onNavigate('signup')}
              id="hero-cta-get-started"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-xl shadow-violet-500/15 hover:shadow-violet-500/25 transition-all flex items-center justify-center space-x-2 group scale-100 hover:scale-[1.03] cursor-pointer"
            >
              <span>Start Free Today</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => onNavigate('signin')}
              id="hero-cta-demo"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800/80 shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current text-slate-500 dark:text-slate-400" />
              <span>Watch Demo</span>
            </button>
          </motion.div>

          {/* Supported platform tags */}
          <div className="mt-16 text-xs font-semibold text-slate-400 dark:text-slate-500 tracking-wider uppercase mb-5">
            Supported Platforms
          </div>
          <div className="flex flex-wrap justify-center gap-2 max-w-xl mx-auto px-4">
            {platforms.map((platform, idx) => (
              <span 
                key={idx} 
                className={`px-3 py-1 rounded-full text-xs font-medium border border-transparent hover:border-violet-200 dark:hover:border-violet-900/60 shadow-sm transition-all duration-300 ${platform.color}`}
              >
                {platform.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 md:py-28 bg-transparent border-y border-slate-200/50 dark:border-white/5 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-16 animate-fade-in">
            <h2 className="text-xs font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase mb-3">Features</h2>
            <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Everything you need to grow
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-4 leading-relaxed">
              Powerful widgets and tools designed specifically to save you hours of mundane operations and boost your organic visibility.
            </p>
          </div>

          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {features.map((feature, idx) => (
              <motion.div 
                key={idx}
                variants={itemVariants}
                className="p-6 rounded-2xl glass-card border border-slate-200/30 dark:border-white/5 hover:border-violet-500/40 hover:-translate-y-1 transition-all duration-300 group"
                id={`feature-card-${idx}`}
              >
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl w-fit shadow-sm border border-slate-100 dark:border-slate-800/60 group-hover:scale-110 transition-transform duration-300 mb-5">
                  {feature.icon}
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 md:py-28 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase mb-3">Pricing</h2>
            <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Simple, transparent pricing
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-4 leading-relaxed">
              Choose the plan that matches your current scale and goals. Upgrade or downgrade seamlessly.
            </p>

            {/* Monthly / Yearly Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 mt-8">
              <button 
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${billingCycle === 'monthly' ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${billingCycle === 'yearly' ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Yearly <span className="ml-1 text-[10px] text-emerald-500 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-1 py-0.5 rounded">Save 20%</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto px-4">
            {/* Free Plan */}
            <div className="rounded-3xl glass-card border border-slate-200/50 dark:border-white/10 p-8 flex flex-col justify-between shadow-lg relative overflow-hidden group hover:border-slate-300 dark:hover:border-white/20 transition-all" id="plan-free-card">
              <div>
                <h3 className="font-display font-medium text-lg text-slate-900 dark:text-white mb-2">Free</h3>
                <div className="flex items-baseline mb-4">
                  <span className="text-4xl font-display font-bold text-slate-900 dark:text-white">$0</span>
                  <span className="text-slate-500 text-xs ml-1">/month</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
                  Perfect for individuals, developers, and creators just getting started with scheduling.
                </p>
                <hr className="border-slate-100/50 dark:border-white/5 mb-6" />
                <ul className="space-y-4">
                  {['1 Social Account', '10 Scheduled Posts/mo', 'Basic Copywriter suggestions', 'Standard Analytics summary', 'Community support'].map((feat, i) => (
                    <li key={i} className="flex items-center text-xs text-slate-650 dark:text-slate-300">
                      <Check className="w-4 h-4 text-emerald-500 mr-2.5 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button 
                onClick={() => onNavigate('signup')}
                className="w-full mt-8 py-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/15 hover:bg-white/25 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/50 dark:border-white/10 transition-all cursor-pointer"
              >
                Get Started
              </button>
            </div>

            {/* Premium Plan */}
            <div className="rounded-3xl glass-card p-8 flex flex-col justify-between shadow-xl relative border-2 border-violet-500/80 dark:border-violet-400/80 overflow-hidden group scale-100 md:scale-[1.02]" id="plan-premium-card">
              <div className="absolute top-4 right-4 px-2.5 py-1 text-[9px] font-bold tracking-wider uppercase text-white bg-violet-600 rounded-full shadow">
                Most Popular
              </div>
              <div>
                <h3 className="font-display font-medium text-lg text-slate-900 dark:text-white mb-2">Premium</h3>
                <div className="flex items-baseline mb-4">
                  <span className="text-4xl font-display font-bold text-slate-900 dark:text-white">
                    {billingCycle === 'monthly' ? '$29' : '$23'}
                  </span>
                  <span className="text-slate-500 text-xs ml-1">/month</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
                  For professionals, scaling creators, and brands demanding advanced automation.
                </p>
                <hr className="border-slate-100 dark:border-slate-850 mb-6" />
                <ul className="space-y-4">
                  {[
                    'Unlimited Social Accounts',
                    'Unlimited Scheduled Posts',
                    'Advanced AI Auto-Reply agent',
                    'Deep Analytics & tracking charts',
                    'Multiple AI Tone presets',
                    'Direct publish with preview panel',
                    'Priority 24/7 client support'
                  ].map((feat, i) => (
                    <li key={i} className="flex items-center text-xs text-slate-600 dark:text-slate-300">
                      <Check className="w-4 h-4 text-violet-500 mr-2.5 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button 
                onClick={() => onNavigate('signup')}
                className="w-full mt-8 py-3 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-lg shadow-violet-500/10 hover:shadow-violet-500/20 transition-all scale-100 hover:scale-[1.01] cursor-pointer"
              >
                Start Free Trial
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 bg-slate-100/60 dark:bg-slate-900/40 border-y border-slate-200/50 dark:border-slate-800/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase mb-3">Testimonials</h2>
            <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Loved by creators
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-4 leading-relaxed">
              Don't just take our word for it. Here is what current creators say about managing socials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4">
            {testimonials.map((test, i) => (
              <div 
                key={i}
                className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-md hover:shadow-lg transition flex flex-col justify-between"
                id={`testimonial-card-${i}`}
              >
                <div>
                  <div className="flex items-center space-x-1 mb-4">
                    {[...Array(test.stars)].map((_, gold) => (
                      <span key={gold} className="text-amber-400 text-base">★</span>
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 italic leading-relaxed mb-6">
                    {test.text}
                  </p>
                </div>
                <div className="flex items-center space-x-3.5 pt-4 border-t border-slate-100 dark:border-slate-900">
                  <img 
                    src={test.avatar} 
                    alt={test.author} 
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 dark:border-slate-800 object-cover" 
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{test.author}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{test.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-50 dark:bg-slate-950 py-12 border-t border-slate-200/50 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-base bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-400 dark:to-fuchsia-400 bg-clip-text text-transparent">
                Social Copilot
              </span>
            </div>
            
            <div className="flex items-center space-x-6 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition">Privacy Policy</a>
              <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition">Terms of Service</a>
              <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition">Support</a>
            </div>

            <div className="text-xs text-slate-400 dark:text-slate-600 font-medium">
              &copy; {new Date().getFullYear()} Social Copilot. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
