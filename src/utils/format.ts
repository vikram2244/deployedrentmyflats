import type { CurrencyCode, ListingType } from '../types';

export function formatPrice(
  price: number,
  currency: CurrencyCode = 'INR',
  listingType: ListingType = 'sale'
): string {
  const safePrice = Number.isFinite(price) ? price : 0;
  let formatted = '';

  if (currency === 'INR') {
    if (listingType === 'sale' && safePrice >= 10000000) {
      const cr = safePrice / 10000000;
      formatted = `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)} Cr`;
    } else if (listingType === 'sale' && safePrice >= 100000) {
      const lakh = safePrice / 100000;
      formatted = `₹${lakh % 1 === 0 ? lakh.toFixed(0) : lakh.toFixed(1)} L`;
    } else {
      formatted = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(safePrice);
    }
  } else {
    formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safePrice);
  }

  return listingType === 'rent' ? `${formatted}/mo` : formatted;
}

export function formatExactCurrency(price: number, currency: CurrencyCode = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(price) ? price : 0);
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isNewListing(isoDate: string, nowMs: number = Date.now()): boolean {
  if (!isoDate) return false;
  const created = new Date(isoDate).getTime();
  if (Number.isNaN(created)) return false;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return nowMs - created <= sevenDaysMs && nowMs - created >= -86400000;
}

export function formatArea(area: number, unit: 'sqft' | 'sqm' = 'sqft'): string {
  return `${new Intl.NumberFormat('en-IN').format(Math.round(area))} ${unit}`;
}
