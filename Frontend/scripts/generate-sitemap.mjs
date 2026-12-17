// Generates public/sitemap.xml from the live catalog API. Fail-soft: if the API
// is unreachable, a sitemap with the static pages is still written.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://chote-miyan-bade-miyan.vercel.app').replace(/\/+$/, '');
const API = (process.env.SITEMAP_API_URL || process.env.VITE_API_BASE_URL || 'https://chotemiyanbademiyan.onrender.com/api/v1').replace(/\/+$/, '');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function fetchAll(resource, key) {
  const items = [];
  for (let page = 1; page <= 50; page += 1) {
    const res = await fetch(`${API}/${resource}?limit=100&page=${page}`, { signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`${resource} HTTP ${res.status}`);
    const { data } = await res.json();
    items.push(...(data[key] || []));
    if (page >= (data.pagination?.pages || 1)) break;
  }
  return items;
}

const urls = [
  { loc: '/', priority: '1.0', changefreq: 'daily' },
  { loc: '/categories', priority: '0.8', changefreq: 'weekly' },
  { loc: '/products', priority: '0.9', changefreq: 'daily' },
  { loc: '/about', priority: '0.5', changefreq: 'monthly' },
  { loc: '/faq', priority: '0.5', changefreq: 'monthly' },
  { loc: '/contact', priority: '0.4', changefreq: 'yearly' },
  { loc: '/privacy-policy', priority: '0.2', changefreq: 'yearly' },
  { loc: '/terms-and-conditions', priority: '0.2', changefreq: 'yearly' },
];

try {
  const [categories, products] = await Promise.all([
    fetchAll('categories', 'categories'),
    fetchAll('products', 'products'),
  ]);
  for (const c of categories) {
    if (c.slug) urls.push({ loc: `/categories/${encodeURIComponent(c.slug)}`, lastmod: c.updatedAt, priority: '0.7', changefreq: 'weekly' });
  }
  for (const p of products) {
    if (p.slug) urls.push({ loc: `/products/${encodeURIComponent(p.slug)}`, lastmod: p.updatedAt, priority: '0.8', changefreq: 'weekly' });
  }
  console.log(`sitemap: ${categories.length} categories, ${products.length} products`);
} catch (error) {
  console.warn(`sitemap: could not read catalog (${error.message}); writing static pages only.`);
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${esc(SITE_URL + u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
mkdirSync(resolve(root, 'public'), { recursive: true });
writeFileSync(resolve(root, 'public/sitemap.xml'), xml);
console.log(`sitemap: wrote ${urls.length} URLs for ${SITE_URL}`);
