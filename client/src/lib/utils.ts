import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNowStrict, isToday, isYesterday } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const numberFormatter = new Intl.NumberFormat('en-US');

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', options).format(value);
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(value: number, digits = 1) {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

export function formatSigned(value: number, digits = 1) {
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(digits)}%`;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTime(value?: string | Date | null) {
  if (!value) return '—';
  return format(new Date(value), 'HH:mm');
}

export function formatDate(value?: string | Date | null) {
  if (!value) return '—';
  return format(new Date(value), 'MMM d, yyyy');
}

export function formatDateTime(value?: string | Date | null) {
  if (!value) return '—';
  return format(new Date(value), 'MMM d · HH:mm');
}

export function formatSmartDate(value?: string | Date | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (isToday(date)) return `Today · ${format(date, 'HH:mm')}`;
  if (isYesterday(date)) return `Yesterday · ${format(date, 'HH:mm')}`;
  return format(date, 'MMM d · HH:mm');
}

export function formatRelative(value?: string | Date | null) {
  if (!value) return '—';
  return formatDistanceToNowStrict(new Date(value), { addSuffix: true });
}

export function formatEta(minutes?: number | null) {
  if (minutes == null) return '—';
  if (minutes <= 0) return 'Now';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function formatDuration(minutes?: number | null) {
  if (minutes == null) return '—';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function safePercent(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 1000) / 10;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function compactNumber(value: number) {
  return numberFormatter.format(value);
}
