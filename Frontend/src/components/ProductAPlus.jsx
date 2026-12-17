import { Link } from 'react-router-dom';
import { formatINR } from '../lib/site.js';

export default function ProductAPlus({ product, price, originalPrice, stock, variant }) {
  const category = product.category?.name;
  const hasDiscount = originalPrice > price;
  const saving = hasDiscount ? originalPrice - price : 0;
  const percent = hasDiscount ? Math.round((1 - price / originalPrice) * 100) : 0;
  const available = stock > 0;
  const variantCount = product.variants?.length || 0;

  const specs = [
    category && ['Category', category],
    product.subcategory?.name && ['Collection', product.subcategory.name],
    product.sku && ['SKU', product.sku],
    variant && Object.keys(variant.attributes || {}).length
      ? ['Option', Object.entries(variant.attributes).map(([k, v]) => `${k}: ${v}`).join(', ')]
      : null,
    hasDiscount && ['MRP', formatINR(originalPrice)],
    ['Aapka daam', formatINR(price)],
    hasDiscount && ['Bachat', `${formatINR(saving)} (${percent}%)`],
    ['Stock', available ? `${stock} piece available` : 'Abhi khatam'],
  ].filter(Boolean);

  return (
    <section className="page-shell aplus" aria-labelledby="aplus-title">
      <div className="aplus-grid">
        <div className="aplus-overview">
          <h2 id="aplus-title">Is cheez ke baare me</h2>
          {product.description && <p className="aplus-lead">{product.description}</p>}
          {hasDiscount && (
            <p className="savings-note">
              MRP {formatINR(originalPrice)} tha, ab {formatINR(price)}. Seedhi {formatINR(saving)} ki bachat.
            </p>
          )}
          {variantCount > 0 && (
            <p>Ye {variantCount} option{variantCount === 1 ? '' : 's'} me aata hai. Upar se apna pick karo, daam aur stock wahin dikh jayega.</p>
          )}
          {category && product.category?.slug && (
            <p>
              <Link to={`/categories/${encodeURIComponent(product.category.slug)}`}>{category} me aur kya hai?</Link>
            </p>
          )}
          <div className="cod-strip">
            <strong>Cash on Delivery</strong>
            <span>Order karo, cheez haath me aaye tab paisa do.</span>
          </div>
        </div>
        <div className="aplus-specs">
          <h3>Ek nazar me</h3>
          <dl>
            {specs.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
