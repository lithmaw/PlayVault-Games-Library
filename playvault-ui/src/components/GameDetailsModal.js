import React, { useEffect, useState } from 'react';
import {
  Heart,
  EyeOff,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";

const fallbackSvg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="360" height="540" viewBox="0 0 360 540"><rect fill="%23333" width="360" height="540"/><text x="50%" y="50%" fill="%23666" text-anchor="middle" dy=".3em" font-size="18">No cover</text></svg>';

const API_BASE = 'http://localhost:8081/api/coupons';

// ── Filter fetched coupons to only those applicable to this game ───────────
const getApplicableCoupons = (allCoupons, game) => {
  if (!game) return [];
  return allCoupons.filter((c) => {
    if (c.scope === 'all') return true;
    if (c.scope === 'platform' && c.scopeValue?.toLowerCase() === game.platform?.toLowerCase()) return true;
    if (c.scope === 'genre'    && c.scopeValue?.toLowerCase() === game.genre?.toLowerCase())    return true;
    if (c.scope === 'specific' && c.scopeValue === String(game.id))                            return true;
    return false;
  });
};

// ── Helpers ────────────────────────────────────────────────────────────────
const money = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return `$${n.toFixed(2)}`;
};

const applyDiscount = (price, discount) => {
  const n = Number(price);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n * (1 - discount / 100);
};

const MetaRow = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 py-2">
    <span className="text-sm uppercase tracking-widest text-neutral-400">{label}</span>
    <span className="text-md text-white/90 text-right truncate max-w-[60%]">{value || '—'}</span>
  </div>
);

// ── Price display with discount ────────────────────────────────────────────
const PriceDisplay = ({ price, selectedCoupon }) => {
  const original = Number(price);
  const hasPrice = Number.isFinite(original) && original > 0;
  const discounted = selectedCoupon && hasPrice ? applyDiscount(price, selectedCoupon.discount) : null;

  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="text-sm uppercase tracking-widest text-neutral-400">Price</span>
      <div className="flex items-center gap-2 text-right">
        {discounted !== null ? (
          <>
            <span className="text-sm line-through text-neutral-500">{money(original)}</span>
            <span className="text-md font-semibold text-[#FF7021]">{money(discounted)}</span>
            <span className="text-[14px] bg-[#FF7021]/20 text-[#FF7021] border border-[#FF7021]/30 px-1.5 py-0.5 rounded-md">
              -{selectedCoupon.discount}%
            </span>
          </>
        ) : (
          <span className="text-md text-white/90">{money(original)}</span>
        )}
      </div>
    </div>
  );
};

const scrollbarStyles = `
  .carousel-scroll::-webkit-scrollbar { height: 4px; }
  .carousel-scroll::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); border-radius: 99px; }
  .carousel-scroll::-webkit-scrollbar-thumb { background: #FF7021; border-radius: 99px; }
  .carousel-scroll::-webkit-scrollbar-thumb:hover { background: #ff8c4a; }
  .carousel-scroll { scrollbar-width: thin; scrollbar-color: #FF7021 rgba(255,255,255,0.05); }
`;

// ── Coupon pill ────────────────────────────────────────────────────────────
const CouponPill = ({ coupon, isSelected, onSelect }) => (
  <div className="flex flex-col items-center gap-2">
    <button
      type="button"
      onClick={() => onSelect(coupon)}
      title={isSelected ? 'Remove coupon' : 'Click to apply'}
      className={[
        "flex items-center gap-1.5 px-3 py-2 border border-dashed rounded-lg transition-colors font-mono text-sm font-base tracking-widest text-[#FF7021]",
        isSelected
          ? "border-[#FF7021] bg-[#FF7021]/50 ring-1 ring-[#FF7021]"
          : "border-[#FF7021] bg-[#FF7021]/20 hover:bg-[#FF7021]/40"
      ].join(' ')}
    >
      {coupon.code}
      {isSelected && <Check size={18} />}
    </button>
  </div>
);

// ── Main modal ─────────────────────────────────────────────────────────────
const GameDetailsModal = ({
  open,
  game,
  onClose,
  isFavorite,
  onToggleFavorite,
  isPrivate,
  onTogglePrivate,
}) => {
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [allCoupons, setAllCoupons]         = useState([]);

  // Reset selected coupon whenever the modal opens for a different game
  useEffect(() => {
    setSelectedCoupon(null);
  }, [game?.id, open]);

  // Fetch all coupons from the database when the modal first opens
  useEffect(() => {
    if (!open) return;

    fetch(`${API_BASE}/getCoupons`)
      .then((r) => r.json())
      .then((data) => setAllCoupons(Array.isArray(data) ? data : []))
      .catch(() => setAllCoupons([]));
  }, [open]);

  // Lock scroll + Escape key
  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const coupons = open && game ? getApplicableCoupons(allCoupons, game) : [];

  const handleCouponSelect = (coupon) => {
    setSelectedCoupon((prev) => (prev?.id === coupon.id ? null : coupon));
  };

  return (
    <AnimatePresence>
      {open && game && (
        <div className="fixed inset-0 z-50">
          <style>{scrollbarStyles}</style>

          {/* Backdrop */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 bg-black/70"
          />

          {/* Modal */}
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <motion.div
              className="w-fit max-w-[900px] rounded-2xl border border-[#1B1B1B] bg-[#0F0F0F] overflow-hidden shadow-2xl relative p-5"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <div className="flex flex-col">
                {/* Top section */}
                <div className="bg-black/30 rounded-xl flex p-4 gap-6">
                  <div className="h-[300px] w-[270px] rounded-xl overflow-hidden bg-neutral-800">
                    <img
                      src={game.imageUrl || fallbackSvg}
                      alt={game.title}
                      className="h-[300px] w-[250px] object-cover"
                      onError={(e) => { e.target.onerror = null; e.target.src = fallbackSvg; }}
                    />
                  </div>

                  <div className="flex flex-col w-full h-full justify-between">
                    <div className="flex flex-col gap-4">
                      <div className="flex justify-between">
                        <h2 className="text-3xl text-white font-semibold">{game.title || 'Untitled game'}</h2>
                        <motion.button
                          type="button"
                          aria-label={isFavorite ? 'Unfavorite' : 'Favorite'}
                          disabled={!onToggleFavorite}
                          onClick={() => onToggleFavorite?.(game.id)}
                          whileHover={onToggleFavorite ? { scale: 1.04 } : undefined}
                          whileTap={onToggleFavorite ? { scale: 0.96 } : undefined}
                          transition={{ type: 'spring', stiffness: 520, damping: 26, mass: 0.4 }}
                          className={[
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium transition",
                            onToggleFavorite ? "bg-white/10 hover:bg-white/15" : "bg-white/5 opacity-60"
                          ].join(' ')}
                        >
                          <Heart
                            size={18}
                            className={isFavorite ? 'text-[#FF7021] fill-[#FF7021]' : 'text-white'}
                          />
                        </motion.button>
                      </div>

                      <div className="rounded-xl border border-white/5 p-3">
                        <MetaRow label="Platform" value={game.platform} />
                        <MetaRow label="Genre"    value={game.genre}    />
                        <PriceDisplay price={game.price} selectedCoupon={selectedCoupon} />
                      </div>
                    </div>

                    {/* ── Coupons section ── */}
                    <div className="text-neutral-400 flex items-start justify-between gap-4 mt-4">
                      <span className="text-sm mt-2.5 flex-shrink-0">AVAILABLE COUPONS:</span>

                      {coupons.length === 0 ? (
                        <span className="text-sm text-neutral-600 mt-2.5">None right now</span>
                      ) : (
                        <div className="flex flex-wrap gap-3 justify-end">
                          {coupons.map((c) => (
                            <CouponPill
                              key={c.id}
                              coupon={c}
                              isSelected={selectedCoupon?.id === c.id}
                              onSelect={handleCouponSelect}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Screenshots */}
                <div className="pt-8">
                  {Array.isArray(game.screenshotUrls) && game.screenshotUrls.length > 0 && (
                    <div className="carousel-scroll flex gap-2 rounded-xl overflow-x-auto pb-3 overflow-y-hidden">
                      {game.screenshotUrls.slice(0, 5).map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="w-[350px] h-[200px] rounded-md overflow-hidden bg-neutral-800 flex-shrink-0"
                        >
                          <img
                            src={url}
                            alt={`Screenshot ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.onerror = null; e.target.src = fallbackSvg; }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer actions */}
                <div className="mt-auto pt-4 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    aria-label={isPrivate ? 'Remove from Private' : 'Add to Private'}
                    onClick={() => onTogglePrivate?.(game.id)}
                    className={[
                      "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition",
                      isPrivate
                        ? 'text-[#FF7021] bg-[#FF7021]/20 hover:bg-[#FF7021]/40'
                        : "text-white bg-white/10 hover:bg-white/15"
                    ].join(' ')}
                  >
                    <EyeOff size={18} className={isPrivate ? 'text-[#FF7021]' : 'text-white'} />
                    {isPrivate ? 'In Private' : 'Add to Private'}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default GameDetailsModal;