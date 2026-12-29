import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Product } from '../sections/ProductCatalog';
import { audioEngine } from '../../lib/audioEngine';
import { X, Trash2, Plus, Minus, ShoppingBag, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export interface CartItem {
  id: string;
  product: Product;
  weight: string;
  grind: string;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [promoError, setPromoError] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);

  if (!isOpen) return null;

  const subtotal = cartItems.reduce((sum, item) => {
    const mult = item.weight === '1kg' ? 3.4 : item.weight === '500g' ? 1.8 : 1.0;
    return sum + item.product.price * mult * item.quantity;
  }, 0);

  const discountAmount = subtotal * discount;
  const shipping = subtotal >= 50 || cartItems.length === 0 ? 0 : 7.5;
  const grandTotal = Math.max(0, subtotal - discountAmount + shipping);

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === 'AURA10') {
      setDiscount(0.1);
      setPromoError('');
      audioEngine.playClick(800);
    } else {
      setPromoError('Invalid promo code. Try "AURA10" for 10% off!');
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsCheckingOut(true);
    audioEngine.playSteamHiss();

    setTimeout(() => {
      setIsCheckingOut(false);
      setOrderComplete(true);

      // Launch Confetti Fireworks!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#d49b54', '#c85a32', '#fff8f0', '#f3a640'],
      });

      onClearCart();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#080504]/80 backdrop-blur-md transition-all animate-in fade-in">
      <div className="w-full max-w-md h-full glass-coffee border-l border-[#d49b54]/20 flex flex-col justify-between p-6 shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d49b54]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#d49b54]" />
            <h3 className="font-serif font-bold text-xl text-cream-foam">Your Artisanal Cart</h3>
          </div>
          <button
            onClick={() => {
              audioEngine.playClick(400);
              onClose();
            }}
            className="p-2 rounded-full text-cream-soft/60 hover:text-cream-foam hover:bg-[#d49b54]/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {orderComplete ? (
          <div className="my-auto flex flex-col items-center text-center gap-4 py-12">
            <div className="w-16 h-16 rounded-full bg-[#d49b54]/20 border border-[#d49b54] flex items-center justify-center text-[#d49b54] animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="font-serif text-3xl font-bold text-cream-foam">Roast Order Confirmed!</h4>
            <p className="text-sm font-sans text-cream-soft/80">
              Your beans are scheduled for immediate micro-batch roasting. Tracking code sent to your inbox.
            </p>
            <button
              onClick={() => {
                setOrderComplete(false);
                onClose();
              }}
              className="mt-4 px-8 py-3 rounded-full bg-[#d49b54] text-[#080504] font-mono font-bold text-xs uppercase tracking-widest"
            >
              Continue Exploring
            </button>
          </div>
        ) : (
          <>
            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto my-4 flex flex-col gap-4 pr-1">
              {cartItems.length === 0 ? (
                <div className="my-auto text-center flex flex-col items-center gap-3 text-cream-soft/50 py-12">
                  <ShoppingBag className="w-12 h-12 stroke-1 text-[#d49b54]/40" />
                  <p className="font-mono text-sm">Your coffee cart is currently empty.</p>
                </div>
              ) : (
                cartItems.map((item) => {
                  const mult = item.weight === '1kg' ? 3.4 : item.weight === '500g' ? 1.8 : 1.0;
                  const itemPrice = (item.product.price * mult * item.quantity).toFixed(2);

                  return (
                    <div
                      key={item.id}
                      className="glass-coffee-card p-4 rounded-2xl border border-[#d49b54]/15 flex items-center justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1">
                        <span className="font-serif font-bold text-sm text-cream-foam">{item.product.name}</span>
                        <span className="text-[11px] font-mono text-[#d49b54]">
                          {item.weight} • {item.grind}
                        </span>
                        <span className="font-serif font-bold text-sm text-cream-foam mt-1">${itemPrice}</span>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 bg-[#080504] p-1.5 rounded-xl border border-[#d49b54]/20">
                        <button
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="p-1 text-cream-soft/60 hover:text-cream-foam"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-mono font-bold px-1">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="p-1 text-cream-soft/60 hover:text-cream-foam"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1 text-red-400/80 hover:text-red-400 ml-1 border-l border-[#d49b54]/20 pl-1.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Promo Code & Order Summary */}
            {cartItems.length > 0 && (
              <div className="flex flex-col gap-4 border-t border-[#d49b54]/15 pt-4">
                {/* Promo Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Promo Code (AURA10)"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="flex-1 bg-[#120b09] border border-[#d49b54]/20 rounded-xl px-3.5 py-2 text-xs font-mono text-cream-foam focus:outline-none focus:border-[#d49b54]"
                  />
                  <button
                    onClick={handleApplyPromo}
                    className="px-4 py-2 bg-[#d49b54]/20 border border-[#d49b54] text-[#d49b54] rounded-xl text-xs font-mono font-bold hover:bg-[#d49b54] hover:text-[#080504] transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoError && <p className="text-[10px] font-mono text-red-400">{promoError}</p>}

                {/* Subtotal Calculations */}
                <div className="flex flex-col gap-1.5 text-xs font-mono text-cream-soft/70">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-cream-foam font-bold">${subtotal.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount (10%)</span>
                      <span>-${discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Express Shipping</span>
                    <span>{shipping === 0 ? <span className="text-emerald-400 font-bold">FREE</span> : `$${shipping.toFixed(2)}`}</span>
                  </div>
                  <div className="flex justify-between text-sm font-serif font-bold text-cream-foam pt-2 border-t border-[#d49b54]/15">
                    <span>Total Amount</span>
                    <span className="text-[#d49b54]">${grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Checkout CTA */}
                <button
                  onClick={handleCheckoutSubmit}
                  disabled={isCheckingOut}
                  className="w-full py-4 rounded-full bg-gradient-to-r from-[#d49b54] to-[#c85a32] text-[#080504] font-bold font-mono text-xs uppercase tracking-widest shadow-xl shadow-[#d49b54]/20 hover:scale-[1.02] active:scale-98 transition-all flex items-center justify-center gap-2"
                >
                  {isCheckingOut ? (
                    <Sparkles className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Complete 3D Checkout • ${grandTotal.toFixed(2)}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
