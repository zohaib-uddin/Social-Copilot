import React from 'react';
import { CoffeeScene3D } from '../3d/CoffeeScene3D';
import { audioEngine } from '../../lib/audioEngine';
import { Sparkles, ArrowRight, Play, Award, Globe, Flame } from 'lucide-react';

interface HeroSectionProps {
  scrollProgress: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ scrollProgress }) => {
  return (
    <section id="hero" className="relative min-h-screen pt-28 pb-16 flex flex-col justify-center overflow-hidden">
      {/* Background Ambient Glow Orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-[#d49b54]/15 via-[#c85a32]/10 to-transparent rounded-full blur-[120px] pointer-events-none animate-glow" />

      <div className="max-w-7xl mx-auto px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Hero Text Column */}
        <div className="lg:col-span-6 flex flex-col items-start gap-6 z-10">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full glass-pill border border-[#d49b54]/30 text-xs font-mono text-[#d49b54]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
            <span>Next-Gen 3D Artisanal Coffee Experience</span>
          </div>

          <h1 className="font-serif text-5xl md:text-7xl font-bold leading-[1.1] text-cream-foam">
            Where Coffee <br />
            <span className="text-gold-gradient italic font-normal">Elevates to Art.</span>
          </h1>

          <p className="text-base md:text-lg text-cream-soft/75 max-w-xl font-sans leading-relaxed">
            Immerse yourself in a cinematic 3D journey. From volcanic soil harvest to precision extraction, experience high-altitude single-origin beans crafted for the discerning palate.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#roast-chamber"
              onClick={() => audioEngine.playClick(500)}
              className="px-8 py-4 rounded-full bg-gradient-to-r from-[#d49b54] to-[#c85a32] text-[#080504] font-bold text-sm tracking-wider uppercase shadow-xl shadow-[#d49b54]/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
            >
              <span>Explore 3D Roaster</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <button
              onClick={() => audioEngine.playSteamHiss()}
              className="px-6 py-4 rounded-full glass-coffee border border-[#d49b54]/30 text-cream-foam text-sm font-mono tracking-wider hover:bg-[#d49b54]/10 transition-all flex items-center gap-2.5"
            >
              <Play className="w-4 h-4 text-[#d49b54] fill-current" />
              <span>Listen Extraction SFX</span>
            </button>
          </div>

          {/* Metric Badges */}
          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-[#d49b54]/15 w-full max-w-lg">
            <div className="flex flex-col">
              <span className="font-serif font-bold text-2xl md:text-3xl text-cream-foam">94.8</span>
              <span className="text-xs font-mono text-cream-soft/60 uppercase">Q-Grader Score</span>
            </div>
            <div className="flex flex-col">
              <span className="font-serif font-bold text-2xl md:text-3xl text-[#d49b54]">2,400m</span>
              <span className="text-xs font-mono text-cream-soft/60 uppercase">High Altitude</span>
            </div>
            <div className="flex flex-col">
              <span className="font-serif font-bold text-2xl md:text-3xl text-cream-foam">100%</span>
              <span className="text-xs font-mono text-cream-soft/60 uppercase">Direct Trade</span>
            </div>
          </div>
        </div>

        {/* Right 3D Viewport Column */}
        <div className="lg:col-span-6 h-[500px] md:h-[600px] w-full relative flex items-center justify-center">
          <CoffeeScene3D scrollProgress={scrollProgress} />
        </div>
      </div>
    </section>
  );
};
