export const SITE_NAME = 'Chote Miyan Bade Miya';
export const SITE_NAME_HI = 'छोटे मियां बड़े मियां';
export const SITE_TAGLINE = 'The Good Finds Store';
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL?.trim() || 'https://chote-miyan-bade-miyan.vercel.app'
).replace(/\/+$/, '');
export const INSTAGRAM_URL = 'https://www.instagram.com/chotemiya.bademiya/';
export const DEFAULT_IMAGE = `${SITE_URL}/brand-logo.png`;

export function absoluteUrl(path = '/') {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function truncate(text, max = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

export function formatINR(value) {
  if (!Number.isFinite(Number(value))) return null;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value));
}
