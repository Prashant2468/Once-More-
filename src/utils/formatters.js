function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getLocalTodayDateStr() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export const REFERENCE_TODAY = getLocalTodayDateStr();

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateTimeStr) {
  if (!dateTimeStr) return '—';
  const normalized = dateTimeStr.includes('T') ? dateTimeStr : `${dateTimeStr}T10:30:00`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return dateTimeStr;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(num) {
  return new Intl.NumberFormat('en-IN').format(num ?? 0);
}

export function daysBetween(startDateStr, endDateStr = REFERENCE_TODAY) {
  const start = new Date(`${startDateStr}T00:00:00`);
  const end = new Date(`${endDateStr}T00:00:00`);
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function addDays(dateStr, days) {
  const base = String(dateStr || getLocalTodayDateStr()).slice(0, 10);
  const d = new Date(`${base}T00:00:00`);
  if (Number.isNaN(d.getTime())) return getLocalTodayDateStr();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function isWithinDays(dateStr, days, refDate = REFERENCE_TODAY) {
  if (!dateStr) return false;
  const diff = daysBetween(dateStr, refDate);
  return diff >= 0 && diff <= days;
}
