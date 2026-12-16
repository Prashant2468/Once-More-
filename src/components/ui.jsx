import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from 'lucide-react';
import { getInitials } from '../utils/formatters';

export function LoadingSpinner({ size = 'md', label = '' }) {
  const cls = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-9 h-9',
  }[size] || 'w-6 h-6';

  return (
    <div className="inline-flex items-center gap-2.5">
      <Loader2 className={`${cls} animate-spin text-[#F75D3E]`} />
      {label && <span className="text-sm font-medium text-gray-600">{label}</span>}
    </div>
  );
}

export function PageLoader({ label = 'Loading data...' }) {
  return (
    <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 animate-fade-in">
      <div className="w-12 h-12 rounded-2xl bg-[#FFF1EE] border border-[#F75D3E]/20 flex items-center justify-center shadow-xs">
        <Loader2 className="w-6 h-6 animate-spin text-[#F75D3E]" />
      </div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
    </div>
  );
}

export function StatusBadge({ status, size = 'md' }) {
  const styles = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dot-emerald-500',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dot-emerald-500',
    Inactive: 'bg-amber-50 text-amber-700 border-amber-200/80 dot-amber-500',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200/80 dot-amber-500',
    Suspended: 'bg-rose-50 text-rose-700 border-rose-200/80 dot-rose-500',
    Blocked: 'bg-rose-50 text-rose-700 border-rose-200/80 dot-rose-500',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200/80 dot-rose-500',
    'In Progress': 'bg-amber-50 text-amber-700 border-amber-200/80 dot-amber-500',
    'Reward Ready': 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dot-emerald-500',
    Redeemed: 'bg-blue-50 text-blue-700 border-blue-200/80 dot-blue-500',
  };

  const dotColors = {
    Active: 'bg-emerald-500',
    Approved: 'bg-emerald-500',
    Inactive: 'bg-amber-500',
    Pending: 'bg-amber-500',
    Suspended: 'bg-rose-500',
    Blocked: 'bg-rose-500',
    Rejected: 'bg-rose-500',
    'In Progress': 'bg-amber-500',
    'Reward Ready': 'bg-emerald-500',
    Redeemed: 'bg-blue-500',
  };

  const cls = styles[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  const dot = dotColors[status] || 'bg-gray-400';
  const sizeCls = size === 'sm' ? 'px-2 py-0.5 text-[10px] gap-1' : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold border whitespace-nowrap ${sizeCls} ${cls}`}
    >
      <span className={`${size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5'} rounded-full ${dot}`} />
      {status}
    </span>
  );
}

export function PlanBadge({ plan }) {
  const map = {
    Starter: 'bg-gray-100 text-gray-700 border-gray-200',
    Growth: 'bg-[#FFF1EE] text-[#F75D3E] border-[#F75D3E]/25',
    Pro: 'bg-[#111317] text-white border-[#111317]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
        map[plan] || map.Starter
      }`}
    >
      {plan}
    </span>
  );
}

export function ShopAvatar({ name, color = '#F75D3E', size = 'md' }) {
  const sizes = {
    sm: 'w-8 h-8 text-xs rounded-lg',
    md: 'w-10 h-10 text-sm rounded-xl',
    lg: 'w-14 h-14 text-lg rounded-2xl',
  }[size] || 'w-10 h-10 text-sm rounded-xl';

  return (
    <div
      className={`${sizes} shrink-0 flex items-center justify-center font-display font-bold text-white shadow-xs`}
      style={{ backgroundColor: color }}
    >
      {getInitials(name)}
    </div>
  );
}

export function StatCard({ title, value, subtext, icon: Icon, accent = false, delay = 0, compact = false }) {
  return (
    <div
      className={`group rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md animate-fade-in-up ${
        compact ? 'p-3 sm:p-4' : 'p-3 sm:p-5'
      } ${
        accent
          ? 'bg-[#111317] text-white border-[#111317] shadow-sm'
          : 'bg-white text-[#111317] border-[#E5E7EB]/90 shadow-2xs'
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p
            className={`font-semibold uppercase tracking-wider leading-tight ${
              compact ? 'text-[10px] sm:text-[11px]' : 'text-[10px] sm:text-xs'
            } ${accent ? 'text-gray-400' : 'text-gray-500'}`}
          >
            {title}
          </p>
          <p
            className={`font-display font-extrabold tracking-tight tabular-nums ${
              compact ? 'mt-1.5 text-xl sm:text-2xl' : 'mt-1.5 sm:mt-2.5 text-xl sm:text-3xl'
            }`}
          >
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
              compact ? 'w-8 h-8 sm:w-10 sm:h-10' : 'w-8 h-8 sm:w-11 sm:h-11'
            } ${
              accent
                ? 'bg-[#F75D3E] text-white'
                : 'bg-[#FFF1EE] text-[#F75D3E] border border-[#F75D3E]/15'
            }`}
          >
            <Icon className={compact ? 'w-4 h-4 sm:w-5 sm:h-5' : 'w-4 h-4 sm:w-5 sm:h-5'} />
          </div>
        )}
      </div>
      {subtext && (
        <div
          className={`border-t font-medium flex items-center gap-1.5 flex-wrap ${
            compact
              ? 'mt-2 pt-2 text-[10px] sm:text-[11px]'
              : 'mt-2.5 sm:mt-3.5 pt-2 sm:pt-3 text-[10.5px] sm:text-xs sm:gap-2'
          } ${accent ? 'border-white/10 text-gray-300' : 'border-gray-100 text-gray-500'}`}
        >
          {subtext}
        </div>
      )}
    </div>
  );
}

export function ProgressBar({ current, total, showLabel = true, size = 'md' }) {
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  const isComplete = current >= total && total > 0;

  return (
    <div className="w-full">
      {showLabel && (
        <div
          className={`flex items-center justify-between ${
            size === 'sm' ? 'text-[10px] mb-1' : 'text-xs mb-1.5'
          }`}
        >
          <span className="font-semibold text-[#111317] tabular-nums">
            {current}/{total}{size === 'sm' ? '' : ' stamps'}
          </span>
          <span
            className={`font-semibold tabular-nums ${
              isComplete ? 'text-emerald-600' : 'text-gray-500'
            }`}
          >
            {pct}%
          </span>
        </div>
      )}
      <div className={`w-full rounded-full bg-gray-100 overflow-hidden ${size === 'sm' ? 'h-1.5' : 'h-2'}`}>
        <div
          className={`h-full rounded-full animate-progress-grow transition-all duration-300 ${
            isComplete ? 'bg-emerald-500' : 'bg-[#F75D3E]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Try adjusting your search or filter criteria.',
  action,
}) {
  return (
    <div className="py-14 px-6 text-center flex flex-col items-center justify-center animate-fade-in">
      <div className="w-12 h-12 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mb-3.5">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-[#111317]">{title}</h3>
      <p className="mt-1 text-xs text-gray-500 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-t border-gray-100 bg-gray-50/50">
      <p className="text-xs text-gray-500">
        Showing <span className="font-semibold text-[#111317] tabular-nums">{start}</span> to{' '}
        <span className="font-semibold text-[#111317] tabular-nums">{end}</span> of{' '}
        <span className="font-semibold text-[#111317] tabular-nums">{totalItems}</span> results
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>

        <div className="flex items-center gap-1">
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                p === currentPage
                  ? 'bg-[#111317] text-white shadow-2xs'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const confirmBtnCls =
    tone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : tone === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white'
      : 'bg-[#F75D3E] hover:bg-[#E5492B] text-white';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-md rounded-2xl bg-white border border-gray-200 shadow-xl p-6 animate-scale-in">
        <h3 className="text-lg font-display font-bold text-[#111317]">{title}</h3>
        <p className="mt-2 text-sm text-gray-600 leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${confirmBtnCls}`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, title, subtitle, onClose, children, maxWidth = 'max-w-xl' }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in overflow-y-auto">
      <div
        className={`w-full ${maxWidth} rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden animate-scale-in my-8`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-100 bg-gray-50/60">
          <div>
            <h3 className="text-base font-display font-bold text-[#111317]">{title}</h3>
            {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'info'
            ? Info
            : CheckCircle2;
        const iconColor =
          toast.type === 'error'
            ? 'text-rose-500'
            : toast.type === 'info'
            ? 'text-[#F75D3E]'
            : 'text-emerald-500';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl bg-[#111317] text-white px-4 py-3.5 shadow-lg border border-white/10 animate-fade-in-up"
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-tight">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-gray-300 mt-1 leading-snug">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-gray-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
