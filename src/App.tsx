import React, { useState, useEffect } from 'react';
import { Navbar } from './components/ui/Navbar';
import { HeroSection } from './components/sections/HeroSection';
import { RoastExplorer } from './components/sections/RoastExplorer';
import { DrinkCustomizer3D } from './components/3d/DrinkCustomizer3D';
import { OriginMapSection } from './components/sections/OriginMapSection';
import { ProductCatalog, Product } from './components/sections/ProductCatalog';
import { CartDrawer, CartItem } from './components/ui/CartDrawer';
import { Flame, Sparkles, Send, ShieldCheck, Heart } from 'lucide-react';
import { audioEngine } from './lib/audioEngine';

export function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubbed, setNewsletterSubbed] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = Math.min(1, Math.max(0, window.scrollY / totalHeight));
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAddToCart = (item: { product: Product; weight: string; grind: string }) => {
    setCartItems((prev) => {
      const existing = prev.find(
        (ci) => ci.product.id === item.product.id && ci.weight === item.weight && ci.grind === item.grind
      );
      if (existing) {
        return prev.map((ci) =>
          ci.id === existing.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      } else {
        return [
          ...prev,
          {
            id: `${item.product.id}-${item.weight}-${item.grind}-${Date.now()}`,
            product: item.product,
            weight: item.weight,
            grind: item.grind,
            quantity: 1,
          },
        ];
      }
    });
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((ci) => (ci.id === id ? { ...ci, quantity: ci.quantity + delta } : ci))
        .filter((ci) => ci.quantity > 0)
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((ci) => ci.id !== id));
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setNewsletterSubbed(true);
    audioEngine.playClick(600);
  };

  return (
    <div className="min-h-screen bg-[#080504] text-cream-foam relative font-sans selection:bg-[#d49b54] selection:text-[#080504]">
      {/* Floating Navbar */}
      <Navbar cartCount={totalCartCount} onOpenCart={() => setIsCartOpen(true)} />

      {/* Main Sections */}
      <main className="relative z-10 space-y-12">
        <HeroSection scrollProgress={scrollProgress} />

        <RoastExplorer />

        {/* 3D Drink Customizer Section */}
        <section id="customizer" className="py-24 max-w-7xl mx-auto px-6">
          <div className="flex flex-col items-center text-center gap-3 mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill border border-[#d49b54]/30 text-xs font-mono text-[#d49b54]">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Section 03 • Molecular Mixology</span>
            </div>
            <h2 className="font-serif text-4xl md:text-5xl font-bold text-cream-foam">
              3D Drink Customizer Lab
            </h2>
            <p className="text-cream-soft/70 max-w-xl text-sm font-sans">
              Test foam density, natural syrup infusions, and ristretto shots with our real-time WebGL beverage simulator.
            </p>
          </div>

          <DrinkCustomizer3D />
        </section>

        <OriginMapSection />

        <ProductCatalog onAddToCart={handleAddToCart} />
      </main>

      {/* Footer */}
      <footer className="border-t border-[#d49b54]/15 bg-[#0b0706] pt-16 pb-12 mt-24 relative z-10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#d49b54] flex items-center justify-center text-[#080504]">
                <Flame className="w-4 h-4 fill-current" />
              </div>
              <span className="font-serif font-bold text-2xl tracking-wider text-cream-foam">
                AURA<span className="text-[#d49b54]">.</span>ROAST
              </span>
            </div>
            <p className="text-xs text-cream-soft/60 font-sans leading-relaxed max-w-sm">
              Artisanal single-origin coffee elevated through 3D WebGL technology and high-altitude micro-lot roasting. Crafted for true connoisseurs.
            </p>
          </div>

          {/* Newsletter Box */}
          <div className="md:col-span-7 glass-coffee-card p-6 rounded-2xl flex flex-col justify-between gap-4">
            <div>
              <h4 className="font-serif font-bold text-lg text-cream-foam">Join The Roaster Club</h4>
              <p className="text-xs font-mono text-cream-soft/60 mt-1">
                Receive secret micro-lot drops & 10% off code: <span className="text-[#d49b54] font-bold">AURA10</span>
              </p>
            </div>

            {newsletterSubbed ? (
              <div className="text-xs font-mono text-emerald-400 bg-emerald-950/40 p-3 rounded-xl border border-emerald-500/20">
                ✦ Welcome to AURA ROAST Club! Check your email for code AURA10.
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="flex gap-2">
                <input
                  type="email"
                  placeholder="Enter your email address..."
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="flex-1 bg-[#080504] border border-[#d49b54]/20 rounded-xl px-4 py-2.5 text-xs font-mono text-cream-foam focus:outline-none focus:border-[#d49b54]"
                  required
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#d49b54] text-[#080504] font-mono text-xs font-bold uppercase tracking-wider hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
                >
                  <span>Subscribe</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 mt-12 pt-6 border-t border-[#d49b54]/10 flex flex-col md:flex-row justify-between items-center gap-4 text-[11px] font-mono text-cream-soft/40">
          <span>© 2026 AURA ROAST 3D Cinematic Experience. All rights reserved.</span>
          <span className="flex items-center gap-1">
            Built with 3D WebGL • Three.js • React • Web Audio
          </span>
        </div>
      </footer>

      {/* Slide-out Shopping Cart */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
      />
    </div>
  );
}

export default App;
