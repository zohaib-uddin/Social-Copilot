import React, { useState } from 'react';
import { audioEngine } from '../../lib/audioEngine';
import { Globe, MapPin, Mountain, Sun, Droplet, ArrowUpRight } from 'lucide-react';

interface Origin {
  id: string;
  region: string;
  country: string;
  elevation: string;
  process: string;
  notes: string[];
  description: string;
  score: number;
  coordinates: string;
}

const ORIGINS: Origin[] = [
  {
    id: 'ethiopia',
    region: 'Yirgacheffe Volcanic Rift',
    country: 'Ethiopia',
    elevation: '2,200m – 2,400m',
    process: 'Washed Heirloom',
    notes: ['Wild Jasmine', 'Bergamot Citrus', 'Peach Blossom'],
    description: 'High altitude volcanic soil produces floral elegance with tea-like clarity and shimmering bergamot acidity.',
    score: 95.2,
    coordinates: '6.1622° N, 38.2058° E',
  },
  {
    id: 'colombia',
    region: 'Huila Andean Ridge',
    country: 'Colombia',
    elevation: '1,850m – 2,100m',
    process: 'Anaerobic Ferment 48h',
    notes: ['Salted Caramel', 'Crisp Gala Apple', 'Milk Chocolate'],
    description: 'Nurtured by Andean mountain breezes, offering rich sweetness, velvety mouthfeel, and balanced fruit acidity.',
    score: 94.4,
    coordinates: '2.5359° N, 75.5277° W',
  },
  {
    id: 'guatemala',
    region: 'Antigua Valley',
    country: 'Guatemala',
    elevation: '1,900m – 2,200m',
    process: 'Sun-Dried Honey',
    notes: ['Smoked Cocoa', 'Roasted Almond', 'Brown Sugar'],
    description: 'Surrounded by three volcanoes, rich mineral ash yields intense body with subtle smoky cacao notes.',
    score: 93.8,
    coordinates: '14.5586° N, 90.7295° W',
  },
  {
    id: 'indonesia',
    region: 'Sumatra Lake Toba',
    country: 'Indonesia',
    elevation: '1,500m – 1,750m',
    process: 'Wet-Hulled Giling Basah',
    notes: ['Dark Truffle', 'Fresh Cedar Wood', 'Spice Clove'],
    description: 'Traditional wet-hulling unlocks deep syrupy body, earthy spice complexity, and low acidity.',
    score: 92.9,
    coordinates: '2.6432° N, 98.8358° E',
  },
];

export const OriginMapSection: React.FC = () => {
  const [selectedId, setSelectedId] = useState('ethiopia');
  const current = ORIGINS.find((o) => o.id === selectedId) || ORIGINS[0];

  return (
    <section id="origins" className="py-24 max-w-7xl mx-auto px-6">
      {/* Header */}
      <div className="flex flex-col items-center text-center gap-3 mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill border border-[#d49b54]/30 text-xs font-mono text-[#d49b54]">
          <Globe className="w-4 h-4 text-emerald-400" />
          <span>Section 04 • Terroir & Harvest</span>
        </div>
        <h2 className="font-serif text-4xl md:text-5xl font-bold text-cream-foam">
          Single-Origin Terroirs
        </h2>
        <p className="text-cream-soft/70 max-w-xl text-sm font-sans">
          Traced directly to micro-lot farmers at extreme elevations. High solar radiation and cool mountain nights slow cherry maturation for intense sugars.
        </p>
      </div>

      {/* Origin Selection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Country Selector Cards */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {ORIGINS.map((origin) => {
            const isSelected = origin.id === selectedId;
            return (
              <button
                key={origin.id}
                onClick={() => {
                  setSelectedId(origin.id);
                  audioEngine.playClick(450);
                }}
                className={`p-5 rounded-2xl border text-left transition-all duration-300 flex items-center justify-between ${
                  isSelected
                    ? 'bg-[#d49b54]/20 border-[#d49b54] text-cream-foam shadow-xl shadow-[#d49b54]/10 translate-x-2'
                    : 'bg-[#120b09]/40 border-[#d49b54]/15 text-cream-soft/70 hover:border-[#d49b54]/40 hover:text-cream-foam'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-xs font-mono text-[#d49b54] font-semibold">{origin.country}</span>
                  <span className="font-serif font-bold text-lg text-cream-foam mt-0.5">{origin.region}</span>
                  <span className="text-[11px] font-mono text-cream-soft/50 mt-1">{origin.elevation}</span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/20">
                    {origin.score} Pt
                  </span>
                  <ArrowUpRight className={`w-4 h-4 transition-transform ${isSelected ? 'rotate-45 text-[#d49b54]' : 'opacity-40'}`} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Origin Showcase Card */}
        <div className="lg:col-span-7 glass-coffee-card p-8 rounded-3xl flex flex-col justify-between gap-8 border border-[#d49b54]/30 relative overflow-hidden">
          <div className="flex flex-col gap-4 z-10">
            <div className="flex items-center justify-between border-b border-[#d49b54]/20 pb-4">
              <div>
                <span className="text-xs font-mono text-[#d49b54] tracking-widest uppercase">GPS Coordinates</span>
                <h3 className="font-mono text-sm text-cream-foam font-bold mt-0.5">{current.coordinates}</h3>
              </div>
              <div className="flex items-center gap-1.5 bg-[#d49b54]/15 px-3 py-1.5 rounded-full border border-[#d49b54]/30 text-xs font-mono text-[#d49b54]">
                <Mountain className="w-3.5 h-3.5" />
                <span>{current.elevation}</span>
              </div>
            </div>

            <div>
              <h4 className="font-serif text-3xl font-bold text-cream-foam">{current.region}</h4>
              <p className="text-sm text-cream-soft/80 mt-3 font-sans leading-relaxed">{current.description}</p>
            </div>

            {/* Tasting Notes Chips */}
            <div className="flex flex-col gap-2 pt-2">
              <span className="text-xs font-mono text-cream-soft/60 uppercase">Primary Tasting Profile</span>
              <div className="flex flex-wrap gap-2">
                {current.notes.map((note) => (
                  <span
                    key={note}
                    className="px-3.5 py-1.5 rounded-full bg-[#d49b54]/10 border border-[#d49b54]/25 text-cream-foam text-xs font-mono"
                  >
                    ✦ {note}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Direct Trade Guarantee Banner */}
          <div className="flex items-center justify-between bg-[#080504]/70 p-4 rounded-xl border border-[#d49b54]/15">
            <div className="flex items-center gap-3">
              <Sun className="w-5 h-5 text-amber-400" />
              <div className="flex flex-col">
                <span className="text-xs font-mono font-bold text-cream-foam">Processing Method</span>
                <span className="text-[11px] font-mono text-cream-soft/60">{current.process}</span>
              </div>
            </div>
            <span className="text-xs font-mono text-[#d49b54] underline cursor-pointer">100% Traceable Lot</span>
          </div>
        </div>
      </div>
    </section>
  );
};
