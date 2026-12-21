import type { CurrencyCode } from './types';

const CURRENCY_CONFIG: Record<CurrencyCode, { locale: string; currency: string; symbol: string }> = {
  INR: { locale: 'en-IN', currency: 'INR', symbol: '₹' },
  USD: { locale: 'en-US', currency: 'USD', symbol: '$' },
  GBP: { locale: 'en-GB', currency: 'GBP', symbol: '£' },
  EUR: { locale: 'de-DE', currency: 'EUR', symbol: '€' },
};

export function formatPrice(amount: number, currency: CurrencyCode): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Free';
  }
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.USD;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${cfg.symbol}${amount.toFixed(2)}`;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function isValidCheckoutUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const EDITORIAL_SWATCHES = [
  { label: 'Warm Ivory', hex: '#F3EDE2' },
  { label: 'Sage Mist', hex: '#DCE5DA' },
  { label: 'Dusty Blush', hex: '#EBD7CF' },
  { label: 'Buttercream', hex: '#F2E6C8' },
  { label: 'Misty Blue', hex: '#CFDCE2' },
  { label: 'Lavender Stone', hex: '#E3DDE8' },
  { label: 'Warm Ochre', hex: '#DFC79A' },
  { label: 'Oatmeal', hex: '#ECE4D6' },
  { label: 'Soft Clay', hex: '#E2CBC0' },
  { label: 'Eucalyptus', hex: '#D4DFDC' },
];
