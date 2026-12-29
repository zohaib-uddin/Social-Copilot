import React, { useState } from 'react';
import { audioEngine } from '../../lib/audioEngine';
import { ShoppingBag, Star, Sparkles, Check, Flame } from 'lucide-react';

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  roast: 'Blonde' | 'Medium' | 'Dark' | 'Obsidian';
  image: string;
  score: number;
  origin: string;
  notes: string[];
}

interface ProductCatalogProps {
  onAddToCart: (item: { product: Product; weight: string; grind: string }) => void;
}

const PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Obsidian Reserve',
    subtitle: 'Signature Dark Espresso Micro-Lot',
    price: 28.0,
    roast: 'Dark',
    image: 'dark_espresso_bag',
    score: 95.2,
    origin: 'Yirgacheffe, Ethiopia',
    notes: ['Smoked Cacao', 'Black Truffle', 'Molasses'],
  },
  {
    id: 'prod-2',
    name: 'Golden Amber Velvet',
    subtitle: 'Balanced Caramel & Roasted Hazelnut',
    price: 24.5,
    roast: 'Medium',
    image: 'golden_roast_bag',
    score: 94.4,
    origin: 'Huila Valley, Colombia',
    notes: ['Salted Caramel', 'Milk Chocolate', 'Crisp Gala Apple'],
  },
  {
    id: 'prod-3',
    name: 'Blonde Flora',
    subtitle: 'High Elevation Jasmine & Bergamot',
    price: 26.5,
    roast: 'Blonde',
    image: 'golden_roast_bag',
    score: 95.8,
    origin: 'Sidama, Ethiopia',
    notes: ['Wild Jasmine', 'Bergamot Citrus', 'Honey'],
  },
  {
    id: 'prod-4',
    name: 'Antigua Smoked Cacao',
    subtitle: 'Volcanic Ash Soil Single Origin',
    price: 29.0,
    roast: 'Obsidian',
    image: 'dark_espresso_bag',
    score: 93.9,
    origin: 'Antigua, Guatemala',
    notes: ['Smoked Cocoa', 'Roasted Almond', 'Brown Sugar'],
  },
];

export const ProductCatalog: React.FC<ProductCatalogProps> = ({ onAddToCart }) => {
  const [selectedWeight, setSelectedWeight] = useState<Record<string, string>>({
    'prod-1': '250g',
    'prod-2': '250g',
    'prod-3': '250g',
    'prod-4': '250g',
  });

  const [selectedGrind, setSelectedGrind] = useState<Record<string, string>>({
    'prod-1': 'Whole Bean',
    'prod-2': 'Whole Bean',
    'prod-3': 'Whole Bean',
    'prod-4': 'Whole Bean',
  });

  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const handleAdd = (product: Product) => {
    audioEngine.playClick(700);
    const weight = selectedWeight[product.id] || '250g';
    const grind = selectedGrind[product.id] || 'Whole Bean';

    onAddToCart({ product, weight, grind });

    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1500);
  };

  return (
    <section id="catalog" className="py-24 max-w-7xl mx-auto px-6">
      {/* Header */}
      <div className="flex flex-col items-center text-center gap-3 mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill border border-[#d49b54]/30 text-xs font-mono text-[#d49b54]">
          <ShoppingBag className="w-4 h-4 text-[#d49b54]" />
          <span>Section 05 • Freshly Roasted Collection</span>
        </div>
        <h2 className="font-serif text-4xl md:text-5xl font-bold text-cream-foam">
          Artisanal Coffee Bags
        </h2>
        <p className="text-cream-soft/70 max-w-xl text-sm font-sans">
          Roasted in micro-batches upon order. Sealed in nitrogen-flushed foil bags with one-way degas valves for peak aroma preservation.
        </p>
      </div>

      {/* Product Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {PRODUCTS.map((prod) => {
          const weight = selectedWeight[prod.id] || '250g';
          const grind = selectedGrind[prod.id] || 'Whole Bean';
          const multiplier = weight === '1kg' ? 3.4 : weight === '500g' ? 1.8 : 1.0;
          const finalPrice = (prod.price * multiplier).toFixed(2);
          const isAdded = addedIds[prod.id];

          return (
            <div
              key={prod.id}
              className="glass-coffee-card rounded-3xl p-6 flex flex-col justify-between border border-[#d49b54]/20 hover:border-[#d49b54]/40 transition-all duration-300 group"
            >
              <div className="flex flex-col gap-4">
                {/* Score & Roast Tag */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold bg-[#d49b54]/15 text-[#d49b54] px-2.5 py-1 rounded-full border border-[#d49b54]/25">
                    {prod.roast} Roast
                  </span>
                  <div className="flex items-center gap-1 text-amber-400 text-xs font-mono font-bold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{prod.score}</span>
                  </div>
                </div>

                {/* Product Bag Mockup Box */}
                <div className="relative h-48 w-full bg-[#080504]/60 rounded-2xl flex items-center justify-center p-4 border border-[#d49b54]/10 group-hover:border-[#d49b54]/30 transition-colors overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-[#d49b54]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="w-24 h-36 bg-gradient-to-b from-[#1f1410] to-[#080504] rounded-xl border border-[#d49b54]/40 shadow-2xl flex flex-col items-center justify-between p-3 text-center transform group-hover:scale-105 transition-transform">
                    <Flame className="w-5 h-5 text-[#d49b54]" />
                    <span className="font-serif text-[11px] font-bold text-cream-foam leading-tight">{prod.name}</span>
                    <span className="text-[9px] font-mono text-[#d49b54]">{weight}</span>
                  </div>
                </div>

                <div>
                  <h3 className="font-serif font-bold text-xl text-cream-foam">{prod.name}</h3>
                  <p className="text-xs font-mono text-cream-soft/60 mt-0.5">{prod.origin}</p>
                </div>

                {/* Tasting Notes */}
                <div className="flex flex-wrap gap-1.5">
                  {prod.notes.map((n) => (
                    <span key={n} className="text-[10px] font-mono text-cream-soft/70 bg-[#120b09] px-2 py-0.5 rounded border border-[#d49b54]/15">
                      {n}
                    </span>
                  ))}
                </div>

                {/* Weight Selector */}
                <div className="flex flex-col gap-1.5 pt-2">
                  <label className="text-[10px] font-mono text-cream-soft/50 uppercase">Bag Weight</label>
                  <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                    {['250g', '500g', '1kg'].map((w) => (
                      <button
                        key={w}
                        onClick={() => setSelectedWeight({ ...selectedWeight, [prod.id]: w })}
                        className={`py-1 rounded border text-center transition-colors ${
                          weight === w
                            ? 'bg-[#d49b54] text-[#080504] border-[#d49b54] font-bold'
                            : 'bg-[#120b09] text-cream-soft/60 border-[#d49b54]/15 hover:border-[#d49b54]/40'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grind Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono text-cream-soft/50 uppercase">Grind Preference</label>
                  <select
                    value={grind}
                    onChange={(e) => setSelectedGrind({ ...selectedGrind, [prod.id]: e.target.value })}
                    className="bg-[#120b09] border border-[#d49b54]/20 text-cream-soft text-xs font-mono p-2 rounded-lg focus:outline-none focus:border-[#d49b54]"
                  >
                    <option value="Whole Bean">Whole Bean (Recommended)</option>
                    <option value="Espresso">Espresso (Fine)</option>
                    <option value="V60 Pour Over">V60 Pour Over (Medium)</option>
                    <option value="French Press">French Press (Coarse)</option>
                  </select>
                </div>
              </div>

              {/* Price & Add Button */}
              <div className="flex items-center justify-between pt-6 border-t border-[#d49b54]/15 mt-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-cream-soft/50 uppercase">Total</span>
                  <span className="font-serif font-bold text-2xl text-cream-foam">${finalPrice}</span>
                </div>

                <button
                  onClick={() => handleAdd(prod)}
                  className={`px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider font-bold transition-all flex items-center gap-2 ${
                    isAdded
                      ? 'bg-emerald-500 text-[#080504]'
                      : 'bg-gradient-to-r from-[#d49b54] to-[#c85a32] text-[#080504] hover:scale-105 active:scale-95 shadow-lg shadow-[#d49b54]/15'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
