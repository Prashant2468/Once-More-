import React, { useMemo, useState } from 'react';
import { addDays, REFERENCE_TODAY } from '../utils/formatters';

const RANGES = [
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: '90d', label: 'Last 90 Days' },
  { key: 'year', label: 'This Year' },
];

export function PlatformOverviewChart({ shops, customers }) {
  const [range, setRange] = useState('this_year_default' === '7d' ? '7d' : 'year');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const buckets = useMemo(() => {
    if (range === '7d') {
      const result = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDays(REFERENCE_TODAY, -i);
        const dt = new Date(`${d}T00:00:00`);
        const label = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        result.push({
          label,
          shops: shops.filter((s) => s.registrationDate === d).length,
          customers: customers.filter((c) => c.registrationDate === d).length,
        });
      }
      return result;
    }

    if (range === '30d') {
      // 6 buckets of 5 days each
      const result = [];
      for (let b = 5; b >= 0; b--) {
        const end = addDays(REFERENCE_TODAY, -b * 5);
        const start = addDays(end, -4);
        const dtEnd = new Date(`${end}T00:00:00`);
        const label = dtEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        result.push({
          label,
          shops: shops.filter((s) => s.registrationDate >= start && s.registrationDate <= end).length,
          customers: customers.filter(
            (c) => c.registrationDate >= start && c.registrationDate <= end
          ).length,
        });
      }
      return result;
    }

    if (range === '90d') {
      // 6 buckets of 15 days each
      const result = [];
      for (let b = 5; b >= 0; b--) {
        const end = addDays(REFERENCE_TODAY, -b * 15);
        const start = addDays(end, -14);
        const dtEnd = new Date(`${end}T00:00:00`);
        const label = dtEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        result.push({
          label,
          shops: shops.filter((s) => s.registrationDate >= start && s.registrationDate <= end).length,
          customers: customers.filter(
            (c) => c.registrationDate >= start && c.registrationDate <= end
          ).length,
        });
      }
      return result;
    }

    // This Year (Jan - Dec 2026)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, idx) => {
      const prefix = `2026-${String(idx + 1).padStart(2, '0')}`;
      return {
        label: m,
        shops: shops.filter((s) => s.registrationDate.startsWith(prefix)).length,
        customers: customers.filter((c) => c.registrationDate.startsWith(prefix)).length,
      };
    });
  }, [range, shops, customers]);

  const maxVal = useMemo(() => {
    const m = Math.max(2, ...buckets.map((b) => Math.max(b.shops, b.customers)));
    return Math.ceil(m * 1.2);
  }, [buckets]);

  const totalShopsInRange = buckets.reduce((s, b) => s + b.shops, 0);
  const totalCustomersInRange = buckets.reduce((s, b) => s + b.customers, 0);

  // SVG chart dimensions
  const width = 680;
  const height = 240;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const groupWidth = plotW / buckets.length;
  const barWidth = Math.min(18, Math.max(8, groupWidth * 0.28));

  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  return (
    <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-display font-bold text-[#111317]">
            Platform Growth Overview
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            New shop and customer registrations ({totalShopsInRange} shops, {totalCustomersInRange} customers in period)
          </p>
        </div>

        {/* Date Filter Pills */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F8F9FB] border border-gray-200/80">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                range === r.key
                  ? 'bg-[#111317] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#111317]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 mb-3 text-xs font-medium text-gray-600">
        <div className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#111317]" />
          <span>New Shop Registrations</span>
        </div>
        <div className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#F75D3E]" />
          <span>New Customer Registrations</span>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto select-none"
          role="img"
          aria-label="Shop and customer registrations chart"
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / maxVal) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#F1F3F6"
                  strokeWidth="1.2"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-gray-400 text-[10px] font-medium tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Bars per bucket */}
          {buckets.map((b, idx) => {
            const centerX = padLeft + idx * groupWidth + groupWidth / 2;
            const shopH = (b.shops / maxVal) * plotH;
            const custH = (b.customers / maxVal) * plotH;
            const shopY = padTop + plotH - shopH;
            const custY = padTop + plotH - custH;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={b.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Hover column highlight */}
                <rect
                  x={padLeft + idx * groupWidth + 2}
                  y={padTop}
                  width={Math.max(10, groupWidth - 4)}
                  height={plotH}
                  rx="8"
                  fill={isHovered ? '#F8F9FB' : 'transparent'}
                />

                {/* Shop Bar */}
                <rect
                  x={centerX - barWidth - 2}
                  y={b.shops > 0 ? shopY : padTop + plotH - 2}
                  width={barWidth}
                  height={b.shops > 0 ? shopH : 2}
                  rx="4"
                  fill={isHovered ? '#2A2F3B' : '#111317'}
                  className="transition-all duration-300"
                />

                {/* Customer Bar */}
                <rect
                  x={centerX + 2}
                  y={b.customers > 0 ? custY : padTop + plotH - 2}
                  width={barWidth}
                  height={b.customers > 0 ? custH : 2}
                  rx="4"
                  fill={isHovered ? '#E5492B' : '#F75D3E'}
                  className="transition-all duration-300"
                />

                {/* X-axis label */}
                <text
                  x={centerX}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10.5px] font-medium ${
                    isHovered ? 'fill-[#111317] font-semibold' : 'fill-gray-500'
                  }`}
                >
                  {b.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIdx !== null && buckets[hoveredIdx] && (
          <div
            className="pointer-events-none absolute top-2 right-3 rounded-xl bg-[#111317] text-white px-3.5 py-2.5 shadow-lg text-xs border border-white/10 animate-fade-in"
          >
            <p className="font-semibold text-gray-200 mb-1">{buckets[hoveredIdx].label}</p>
            <div className="flex items-center justify-between gap-4">
              <span className="text-gray-400">Shops:</span>
              <span className="font-bold tabular-nums">{buckets[hoveredIdx].shops}</span>
            </div>
            <div className="flex items-center justify-between gap-4 mt-0.5">
              <span className="text-[#F75D3E]">Customers:</span>
              <span className="font-bold tabular-nums">{buckets[hoveredIdx].customers}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
