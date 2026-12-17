import { SITE_NAME, absoluteUrl } from './site.js';

export function breadcrumbSchema(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqSchema(faqs) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

export function graph(...nodes) {
  return { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) };
}

export function productSchema(product, { price, available, images, url }) {
  const variants = (product.variants || []).filter((v) => Number.isFinite(Number(v.sellingPrice)));
  const prices = variants.map((v) => Number(v.sellingPrice));
  const availability = `https://schema.org/${available ? 'InStock' : 'OutOfStock'}`;
  const offers =
    prices.length > 1 && Math.min(...prices) !== Math.max(...prices)
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: prices.length,
          availability,
          url,
        }
      : {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: Number(price),
          availability,
          url,
        };
  return {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: product.description || `${product.name} from ${SITE_NAME}`,
    sku: product.sku || undefined,
    image: images.length ? images : undefined,
    category: product.category?.name,
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers,
  };
}
