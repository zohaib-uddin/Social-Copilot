/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CreditCard, Check, Sparkles, HelpCircle, ArrowUpRight, Zap, Ban } from 'lucide-react';

interface BillingTabProps {
  userPlan: 'free' | 'premium';
  onUpgradePlan: () => void;
  onDowngradePlan: () => void;
}

export default function BillingTab({ userPlan, onUpgradePlan, onDowngradePlan }: BillingTabProps) {
  const [activeFrequency, setActiveFrequency] = useState<'monthly' | 'yearly'>('monthly');

  const premiumCost = activeFrequency === 'monthly' ? 29 : 23;

  return (
    <div className="space-y-6 animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Dynamic current subscription banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-widest font-mono">Current Subscription Plan</span>
          <h2 className="font-display font-black text-xl text-slate-950 dark:text-white flex items-center">
            <span>Social Copilot {userPlan === 'premium' ? 'Premium' : 'Free Sandbox Tier'}</span>
            {userPlan === 'premium' && (
              <span className="ml-2.5 px-2.5 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-extrabold bg-violet-600 text-white shadow-xs">
                Active Pro
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 font-medium leading-normal">
            {userPlan === 'premium' 
              ? 'Your subscription renews automatically on June 29, 2026. Custom invoicing is active.' 
              : 'You are currently on our standard trial playground. Upgrade to deploy calendar threads automatically.'
            }
          </p>
        </div>

        <div className="relative z-10 flex items-center space-x-2">
          {userPlan === 'free' ? (
            <button
              onClick={onUpgradePlan}
              id="billing-upgrade-top-btn"
              className="px-4.5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-md shadow-violet-500/10 transition-all flex items-center justify-center space-x-1 cursor-pointer scale-100 hover:scale-[1.02]"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Upgrade to Premium</span>
            </button>
          ) : (
            <button
              onClick={onDowngradePlan}
              id="billing-cancel-top-btn"
              className="px-4.5 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-red-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50/50 transition cursor-pointer"
            >
              <span>Downgrade Sandbox</span>
            </button>
          )}
        </div>

        {/* Backdrop decorative circles */}
        <div className="absolute -left-16 -top-16 w-32 h-32 bg-violet-500/5 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Pricing Comparison Grid inside dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {/* Sandbox Tier Status */}
        <div className="p-6 rounded-2xl glass-card border border-slate-200/40 dark:border-white/10 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono mb-1">Sandbox Plan</h3>
            <div className="text-2xl font-display font-black text-slate-950 dark:text-white">$0</div>
            <p className="text-[10px] text-slate-500 leading-normal mt-2.5">
              General sandbox testing workspace. No automated background dispatching of scheduled calendar rows.
            </p>
            <hr className="border-slate-100 dark:border-slate-850/80 my-4" />
            <ul className="space-y-3">
              {['1 active social connection', '10 trial scheduled post rows/mo', 'General AI editor tips', 'Support desk general response'].map((f, idx) => (
                <li key={idx} className="flex items-center text-xs text-slate-600 dark:text-slate-400">
                  <Check className="w-3.5 h-3.5 text-slate-400 mr-2 flex-shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {userPlan === 'free' && (
            <div className="mt-8 text-xs font-bold font-mono text-center text-slate-400 py-2.5 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              ⬤ CURRENT ACTIVE LEVEL
            </div>
          )}
        </div>

        {/* Premium Upgrade Plan */}
        <div className={`p-6 rounded-2xl glass-card border-2 flex flex-col justify-between shadow-lg relative overflow-hidden ${userPlan === 'premium' ? 'border-emerald-500/80' : 'border-violet-500/80'}`}>
          <div className="absolute top-4 right-4 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white bg-violet-600 rounded">
            Recommended
          </div>
          
          <div>
            <h3 className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-widest font-mono mb-1">Premium Suite</h3>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-2xl font-display font-black text-slate-900 dark:text-white">${premiumCost}</span>
              <span className="text-xs text-slate-450 mr-1">/mo</span>
              <span className="text-[9px] bg-amber-50 dark:bg-amber-950 px-1 py-0.5 rounded text-amber-700 dark:text-amber-400 font-bold">Safe Playground Mock</span>
            </div>
            
            <p className="text-[10px] text-slate-500 leading-normal mt-2.5">
              Unlock synchronized cross-profile publishing. Complete access to smart comments AI dispatch, auto replies, custom calendar date schedules.
            </p>
            <hr className="border-slate-100 dark:border-slate-850 my-4" />
            <ul className="space-y-3">
              {[
                'Unlimited account connections',
                'Unlimited editorial postings scheduled',
                'Co-pilot AI auto-reply suggestions & rule keyword dispatch',
                'Consolidated click metrics trends graph chart',
                'Instant social network mock previews (Twitter, LinkedIn, Instagram)',
                'Priority Slack and email client support desk'
              ].map((f, idx) => (
                <li key={idx} className="flex items-center text-xs text-slate-600 dark:text-slate-350">
                  <Check className="w-3.5 h-3.5 text-violet-500 mr-2 flex-shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {userPlan === 'premium' ? (
            <div className="mt-8 text-xs font-bold font-mono text-center text-emerald-500 py-2.5 border border-dashed border-emerald-500/30 rounded-xl bg-emerald-50/10">
              ✔ ACTIVE SUBSCRIPTION
            </div>
          ) : (
            <button
              onClick={onUpgradePlan}
              id="billing-upgrade-bottom-btn"
              className="w-full mt-8 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold rounded-xl shadow-lg hover:shadow-violet-500/20 transition cursor-pointer"
            >
              Activate Premium Trial Now
            </button>
          )}
        </div>
      </div>

    </div>
  );
}
