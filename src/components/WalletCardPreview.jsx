import React, { useEffect, useRef, useState } from 'react';
import {
  Coffee,
  Star,
  Heart,
  Award,
  Stamp,
  Sparkles,
  Gift,
  AtSign,
  Globe,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { getInitials } from '../utils/formatters';

const ICON_MAP = {
  coffee: Coffee,
  star: Star,
  heart: Heart,
  award: Award,
  stamp: Stamp,
  sparkles: Sparkles,
};

export function WalletCardPreview({
  shop,
  program,
  design,
  currentStamps = 6,
  customerName = 'Rahul Patel',
  membershipId = 'MEM-4001',
  totalRedeems = 0,
  compact = false,
  showSocialLinks = false,
}) {
  const cfg = design || program?.cardDesign || {};
  const requiredStamps = Number(program?.requiredStamps || 10);
  const clampedStamps = Math.min(requiredStamps, Math.max(0, currentStamps));
  const remaining = Math.max(0, requiredStamps - clampedStamps);

  // Detect live stamp increment and trigger bounce + sparkle animation on newly earned slots
  const prevStampsRef = useRef(clampedStamps);
  const [freshSlots, setFreshSlots] = useState([]);

  useEffect(() => {
    const prev = prevStampsRef.current;
    if (clampedStamps > prev) {
      const gained = [];
      for (let s = prev + 1; s <= clampedStamps; s++) {
        gained.push(s);
      }
      setFreshSlots(gained);
      const t = setTimeout(() => setFreshSlots([]), 1600);
      prevStampsRef.current = clampedStamps;
      return () => clearTimeout(t);
    }
    prevStampsRef.current = clampedStamps;
    return undefined;
  }, [clampedStamps]);

  const StampIcon = ICON_MAP[cfg.stampIcon] || Stamp;

  const backgroundStyle = cfg.bgImageUrl
    ? {
        backgroundImage: `linear-gradient(135deg, rgba(17,19,23,0.72), rgba(17,19,23,0.58)), url(${cfg.bgImageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : cfg.useGradient
    ? {
        background: `linear-gradient(135deg, ${cfg.bgColor || '#111317'} 0%, ${
          cfg.gradientEnd || '#272A34'
        } 100%)`,
      }
    : {
        backgroundColor: cfg.bgColor || '#111317',
      };

  const borderCls =
    cfg.borderStyle === 'dashed'
      ? 'border-2 border-dashed border-white/35'
      : cfg.borderStyle === 'solid'
      ? 'border border-black/15 ring-1 ring-white/20'
      : cfg.borderStyle === 'glow'
      ? 'border border-amber-300/50 shadow-[0_14px_40px_-10px_rgba(245,158,11,0.38)]'
      : 'border border-white/10';

  const radiusCls = cfg.cornerRadius || 'rounded-2xl';
  const fontCls =
    cfg.fontStyle === 'classic'
      ? 'font-serif'
      : cfg.fontStyle === 'mono'
      ? 'font-mono'
      : 'font-display';

  const slots = Array.from({ length: requiredStamps }, (_, i) => i + 1);
  const colsClass =
    requiredStamps <= 5 ? 'grid-cols-5' : requiredStamps <= 8 ? 'grid-cols-4' : 'grid-cols-5';

  return (
    <div
      className={`relative overflow-hidden transition-all duration-300 shadow-xl ${radiusCls} ${borderCls} ${
        compact ? 'p-5' : 'p-6'
      }`}
      style={{
        ...backgroundStyle,
        color: cfg.primaryTextColor || '#FFFFFF',
      }}
    >
      {/* Subtle decorative radial highlight */}
      <div
        className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full blur-2xl opacity-20"
        style={{ backgroundColor: cfg.stampActiveColor || '#F75D3E' }}
      />

      {/* Top Row: Shop Logo + Name + Stamp Counter */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {shop?.logoUrl ? (
            <img
              src={shop.logoUrl}
              alt={shop.name}
              className="w-11 h-11 rounded-xl object-cover border border-white/20 bg-white shrink-0"
            />
          ) : (
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0 shadow-sm border border-white/20"
              style={{ backgroundColor: shop?.logoColor || '#F75D3E' }}
            >
              {getInitials(shop?.name || 'OM')}
            </div>
          )}
          <div className="min-w-0">
            <p
              className="text-[11px] font-semibold uppercase tracking-wider truncate"
              style={{ color: cfg.secondaryTextColor || '#D1D5DB' }}
            >
              {shop?.name || 'Shop Name'}
            </p>
            <h3 className={`text-lg font-extrabold tracking-tight truncate ${fontCls}`}>
              {cfg.cardTitle || program?.name || 'Loyalty Pass'}
            </h3>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-xs transition-transform ${
              freshSlots.length > 0 ? 'scale-110' : ''
            }`}
            style={{
              backgroundColor: cfg.stampInactiveColor || 'rgba(255,255,255,0.16)',
              color: cfg.primaryTextColor || '#FFFFFF',
            }}
          >
            {clampedStamps}/{requiredStamps}
          </span>
          {totalRedeems > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/90 text-white text-[10px] font-bold shadow-xs">
              <CheckCircle2 className="w-2.5 h-2.5" />
              Redeems: {totalRedeems}
            </span>
          )}
        </div>
      </div>

      {/* Program Name & Description */}
      <div className="relative mt-3">
        <p className="text-xs font-semibold opacity-95">{program?.name}</p>
        <p
          className="text-[11px] mt-0.5 line-clamp-2 leading-relaxed"
          style={{ color: cfg.secondaryTextColor || '#D1D5DB' }}
        >
          {program?.description}
        </p>
      </div>

      {/* Stamp Grid */}
      <div className={`relative mt-4 grid ${colsClass} gap-2`}>
        {slots.map((slot) => {
          const isFilled = slot <= clampedStamps;
          const isFresh = freshSlots.includes(slot);
          return (
            <div
              key={slot}
              className={`relative h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
                isFresh ? 'animate-stamp-bounce ring-2 ring-white/80' : ''
              }`}
              style={{
                backgroundColor: isFilled
                  ? cfg.stampActiveColor || '#F75D3E'
                  : cfg.stampInactiveColor || 'rgba(255,255,255,0.15)',
                color: isFilled ? '#FFFFFF' : cfg.secondaryTextColor || '#D1D5DB',
                transform: isFilled ? 'scale(1)' : 'scale(0.97)',
              }}
            >
              {isFresh && (
                <span className="absolute -top-2 -right-1.5 w-5 h-5 rounded-full bg-amber-300 text-[#111317] flex items-center justify-center shadow-sm animate-bounce">
                  <Sparkles className="w-3 h-3" />
                </span>
              )}
              {isFilled ? (
                <StampIcon className="w-4 h-4" />
              ) : (
                <span className="text-[11px] font-bold opacity-75 tabular-nums">{slot}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Reward & Membership Footer (No QR code inside wallet card) */}
      <div
        className="relative mt-5 pt-4 flex items-center justify-between gap-3 border-t"
        style={{ borderColor: 'rgba(255,255,255,0.16)' }}
      >
        <div className="min-w-0 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold">
            <Gift className="w-3.5 h-3.5 shrink-0" style={{ color: cfg.stampActiveColor || '#F75D3E' }} />
            <span className="truncate">{program?.rewardTitle || program?.rewardName}</span>
          </div>
          <p className="text-[11px]" style={{ color: cfg.secondaryTextColor || '#D1D5DB' }}>
            {remaining === 0
              ? 'Reward Unlocked! Ready to redeem.'
              : `${remaining} more stamp${remaining === 1 ? '' : 's'} to unlock reward`}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[11px] font-bold truncate max-w-[130px]">{customerName}</p>
          <p className="text-[10px] font-mono opacity-80">{membershipId}</p>
        </div>
      </div>

      {/* Reward Redeemed Confirmation & Total Redeems Message */}
      {totalRedeems > 0 && (
        <div
          className="relative mt-3 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-semibold"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.22)',
            border: '1px solid rgba(52, 211, 153, 0.45)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            {clampedStamps === 0
              ? 'You got a reward redeemed! New card started.'
              : 'Reward redeemed previously on this card!'}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/15 font-bold tabular-nums shrink-0">
            Total Redeems: {totalRedeems}
          </span>
        </div>
      )}

      {/* Optional Shop Social / Google Review Strip */}
      {showSocialLinks && (shop?.googleReviewUrl || shop?.instagramUrl || shop?.websiteUrl) && (
        <div
          className="relative mt-3 pt-3 border-t flex flex-wrap items-center gap-2 text-[10px] font-semibold"
          style={{ borderColor: 'rgba(255,255,255,0.14)' }}
        >
          {shop.googleReviewUrl && (
            <a
              href={shop.googleReviewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
            >
              <Star className="w-3 h-3" />
              Google Review
            </a>
          )}
          {shop.instagramUrl && (
            <a
              href={shop.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
            >
              <AtSign className="w-3 h-3" />
              Instagram
            </a>
          )}
          {shop.websiteUrl && (
            <a
              href={shop.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
            >
              <Globe className="w-3 h-3" />
              Website
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
