import React, { useState } from 'react';
import { audioEngine } from '../../lib/audioEngine';
import { Volume2, VolumeX, ShoppingBag, Flame, Menu, X } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cartCount, onOpenCart }) => {
  const [isAudioOn, setIsAudioOn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleToggleAudio = () => {
    const active = audioEngine.toggleAmbientCafe();
    setIsAudioOn(active);
  };

  const navLinks = [
    { label: '3D Experience', href: '#hero' },
    { label: 'Roast Chamber', href: '#roast-chamber' },
    { label: '3D Customizer', href: '#customizer' },
    { label: 'Origin Map', href: '#origins' },
    { label: 'Product Catalog', href: '#catalog' },
  ];

  return (
    <nav className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-6xl glass-coffee px-6 py-3.5 rounded-full border border-[#d49b54]/20 flex items-center justify-between shadow-2xl transition-all">
      {/* Brand Logo */}
      <a href="#hero" className="flex items-center gap-2.5 group">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#d49b54] to-[#c85a32] p-0.5 flex items-center justify-center shadow-lg shadow-[#d49b54]/20 group-hover:scale-110 transition-transform">
          <div className="w-full h-full bg-[#080504] rounded-full flex items-center justify-center">
            <Flame className="w-4 h-4 text-[#d49b54] group-hover:text-amber-400 transition-colors" />
          </div>
        </div>
        <div className="flex flex-col">
          <span className="font-serif font-bold text-lg tracking-wider text-cream-foam leading-none">
            AURA<span className="text-[#d49b54]">.</span>ROAST
          </span>
          <span className="text-[9px] font-mono tracking-widest text-cream-soft/50 uppercase">Cinematic 3D</span>
        </div>
      </a>

      {/* Desktop Navigation */}
      <div className="hidden md:flex items-center gap-8">
        {navLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            onClick={() => audioEngine.playClick(400)}
            className="text-xs font-mono tracking-wider text-cream-soft/75 hover:text-[#d49b54] transition-colors relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-0.5 after:bg-[#d49b54] hover:after:w-full after:transition-all"
          >
            {link.label}
          </a>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3">
        {/* Ambient Cafe Sound Toggle */}
        <button
          onClick={handleToggleAudio}
          title={isAudioOn ? 'Mute Cafe Ambience' : 'Play 3D Cafe Ambience'}
          className={`p-2.5 rounded-full border transition-all flex items-center justify-center ${
            isAudioOn
              ? 'bg-[#d49b54]/20 border-[#d49b54] text-[#d49b54] animate-pulse'
              : 'bg-[#120b09]/50 border-[#d49b54]/20 text-cream-soft/60 hover:text-cream-foam hover:border-[#d49b54]/40'
          }`}
        >
          {isAudioOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Shopping Cart Button */}
        <button
          onClick={() => {
            audioEngine.playClick(600);
            onOpenCart();
          }}
          className="relative p-2.5 rounded-full bg-gradient-to-r from-[#d49b54] to-[#c85a32] text-[#080504] font-bold shadow-lg shadow-[#d49b54]/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
        >
          <ShoppingBag className="w-4 h-4" />
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#080504] text-[#d49b54] border border-[#d49b54] rounded-full text-[10px] font-mono flex items-center justify-center font-bold">
              {cartCount}
            </span>
          )}
        </button>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-cream-soft/80 hover:text-cream-foam"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="absolute top-full left-0 right-0 mt-3 p-6 glass-coffee rounded-2xl border border-[#d49b54]/20 flex flex-col gap-4 md:hidden animate-in fade-in slide-in-from-top-4">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => {
                setMobileMenuOpen(false);
                audioEngine.playClick(400);
              }}
              className="text-sm font-mono text-cream-soft hover:text-[#d49b54] py-1 border-b border-[#d49b54]/10"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
};
