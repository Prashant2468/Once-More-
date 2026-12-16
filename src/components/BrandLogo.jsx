import React from 'react';

export function BrandLogo({
  size = 'md',
  variant = 'dark',
  showSubtitle = false,
  subtitle = 'Super Admin',
  collapsed = false,
  platformName = 'Once More',
  logoStyle = 'coral',
}) {
  const dimensions = {
    sm: { box: 'w-8 h-8', text: 'text-base', sub: 'text-[10px]' },
    md: { box: 'w-10 h-10', text: 'text-lg', sub: 'text-[11px]' },
    lg: { box: 'w-12 h-12', text: 'text-2xl', sub: 'text-xs' },
  }[size] || { box: 'w-10 h-10', text: 'text-lg', sub: 'text-[11px]' };

  const badgeColors = {
    coral: { bg: '#F75D3E', ring: '#FFFFFF', dot: '#111317', center: '#FFFFFF' },
    obsidian: { bg: '#111317', ring: '#F75D3E', dot: '#FFFFFF', center: '#F75D3E' },
    minimal: { bg: '#FFFFFF', ring: '#F75D3E', dot: '#111317', center: '#F75D3E' },
  }[logoStyle] || { bg: '#F75D3E', ring: '#FFFFFF', dot: '#111317', center: '#FFFFFF' };

  const isLightText = variant === 'light';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${dimensions.box} shrink-0 rounded-xl flex items-center justify-center shadow-sm transition-transform duration-200 hover:scale-105 ${
          logoStyle === 'minimal' ? 'border border-[#E5E7EB]' : ''
        }`}
        style={{ backgroundColor: badgeColors.bg }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" fill="none" className="w-4/5 h-4/5">
          <rect
            x="3"
            y="3"
            width="42"
            height="42"
            rx="11"
            stroke={badgeColors.ring}
            strokeOpacity={logoStyle === 'minimal' ? '0.2' : '0.25'}
            strokeWidth="1.5"
          />
          <path
            d="M32.5 19A10.5 10.5 0 1 0 34 27.5"
            stroke={badgeColors.ring}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M28.2 19.8H33.8V14.2"
            stroke={badgeColors.ring}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="4" fill={badgeColors.dot} />
          <circle cx="24" cy="24" r="1.6" fill={badgeColors.center} />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-tight min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-display font-extrabold tracking-tight truncate ${dimensions.text} ${
                isLightText ? 'text-white' : 'text-[#111317]'
              }`}
            >
              {platformName}
            </span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#F75D3E] shrink-0" />
          </div>
          {showSubtitle && (
            <span
              className={`${dimensions.sub} font-medium tracking-wide uppercase ${
                isLightText ? 'text-gray-400' : 'text-gray-500'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
