import React, { useState } from 'react';
import { RoastChamber3D, RoastLevel } from '../3d/RoastChamber3D';
import { Flame, Compass, Coffee, Award, Sparkles } from 'lucide-react';

const FLAVOR_PROFILES: Record<RoastLevel, { acidity: number; body: number; sweetness: number; aroma: number; brew: string }> = {
  blonde: { acidity: 95, body: 40, sweetness: 85, aroma: 90, brew: 'V60 Pour Over & Chemex' },
  medium: { acidity: 70, body: 75, sweetness: 90, aroma: 88, brew: 'Aeropress & Drip' },
  dark: { acidity: 35, body: 95, sweetness: 70, aroma: 92, brew: 'Lever Espresso Machine' },
  obsidian: { acidity: 15, body: 100, sweetness: 50, aroma: 85, brew: 'French Press & Moka Pot' },
};

export const RoastExplorer: React.FC = () => {
  const [activeLevel, setActiveLevel] = useState<RoastLevel>('dark');
  const profile = FLAVOR_PROFILES[activeLevel];

  return (
    <section id="roast-chamber" className="py-24 max-w-7xl mx-auto px-6">
      {/* Section Header */}
      <div className="flex flex-col items-center text-center gap-3 mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill border border-[#d49b54]/30 text-xs font-mono text-[#d49b54]">
          <Flame className="w-4 h-4 text-orange-500" />
          <span>Section 02 • Thermal Transformation</span>
        </div>
        <h2 className="font-serif text-4xl md:text-5xl font-bold text-cream-foam">
          The 3D Roast Chamber
        </h2>
        <p className="text-cream-soft/70 max-w-2xl text-sm font-sans">
          Observe real-time cellular Maillard reactions inside our 3D drum. Watch beans evolve from vibrant green to rich obsidian espresso.
        </p>
      </div>

      {/* 3D Drum Simulator */}
      <RoastChamber3D onRoastChange={setActiveLevel} />

      {/* Flavor Radar & Brewing Recommendations */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Flavor Metrics */}
        <div className="glass-coffee-card p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#d49b54]/15 pb-3">
            <span className="font-serif font-bold text-lg text-cream-foam">Flavor Profile Breakdown</span>
            <Sparkles className="w-4 h-4 text-[#d49b54]" />
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div>
              <div className="flex justify-between mb-1 text-cream-soft">
                <span>Bright Acidity</span>
                <span className="text-[#d49b54] font-bold">{profile.acidity}%</span>
              </div>
              <div className="w-full h-2 bg-[#080504] rounded-full overflow-hidden border border-[#d49b54]/15">
                <div className="h-full bg-amber-400 rounded-full transition-all duration-500" style={{ width: `${profile.acidity}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1 text-cream-soft">
                <span>Crema & Body Density</span>
                <span className="text-[#d49b54] font-bold">{profile.body}%</span>
              </div>
              <div className="w-full h-2 bg-[#080504] rounded-full overflow-hidden border border-[#d49b54]/15">
                <div className="h-full bg-orange-600 rounded-full transition-all duration-500" style={{ width: `${profile.body}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1 text-cream-soft">
                <span>Natural Sweetness</span>
                <span className="text-[#d49b54] font-bold">{profile.sweetness}%</span>
              </div>
              <div className="w-full h-2 bg-[#080504] rounded-full overflow-hidden border border-[#d49b54]/15">
                <div className="h-full bg-amber-600 rounded-full transition-all duration-500" style={{ width: `${profile.sweetness}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Ideal Extraction Method */}
        <div className="glass-coffee-card p-6 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#d49b54]/15 border border-[#d49b54]/30 flex items-center justify-center text-[#d49b54]">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-cream-foam text-lg">Recommended Brew Method</h4>
              <p className="text-xs font-mono text-[#d49b54]">{profile.brew}</p>
            </div>
          </div>

          <p className="text-xs text-cream-soft/70 font-sans leading-relaxed mt-4">
            For maximum extraction clarity, grind fresh 15 minutes before brewing. Maintain water temperature between 91°C – 94°C for optimal aroma extraction.
          </p>
        </div>
      </div>
    </section>
  );
};
