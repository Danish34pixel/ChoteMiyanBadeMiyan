import { ImageOff, Minus, Plus, ShoppingBag, Trash2, TriangleAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/Feedback.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import Seo from '../components/Seo.jsx';
import { lineKey, useCart } from '../cart/CartContext.jsx';
import { useCartQuote } from '../cart/use-cart-quote.js';
import { attributeText } from '../lib/orders.js';
import { formatINR } from '../lib/site.js';

export default function CartPage() {
  const { items, setQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const { quote, loading, error } = useCartQuote(items);

  const lines = items.map((item) => {
    const live = quote?.byKey.get(lineKey(item));
    return { item, live };
  });
  const blocked = lines.some(({ live }) => live && !live.available);
  const payableCount = lines.reduce((n, { live }) => n + (live?.available ? live.quantity : 0), 0);

  return (
    <div className="page-shell inner-page cart-page">
      <Seo title="Your Bag" description="Review the items in your bag." noindex />
      <div className="page-intro page-intro-compact">
        <span className="eyebrow">YOUR BAG</span>
        <h1>{items.length ? 'Review your finds' : 'Your bag is empty'}</h1>
      </div>

      {!items.length ? (
        <div className="cart-empty">
          <ShoppingBag size={40} strokeWidth={1.3} />
          <p>Nothing here yet. Let’s find something you’ll love.</p>
          <Link className="button button-dark" to="/products">Browse products</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-lines">
            {error && <ErrorState error={error} />}
            {lines.map(({ item, live }) => {
              const key = lineKey(item);
              const name = live?.name || item.name;
              const image = live?.image || item.image;
              const price = live?.unitPrice ?? item.unitPrice;
              const attrs = attributeText(live?.attributes || item.attributes);
              const max = live?.stock ? Math.min(99, live.stock) : 99;
              const unavailable = live && !live.available;
              return (
                <article key={key} className={`cart-line${unavailable ? ' cart-line-issue' : ''}`}>
                  <Link className="cart-line-image" to={`/products/${encodeURIComponent(live?.slug || item.slug)}`}>
                    {image ? <img src={image} alt={name} width="120" height="120" loading="lazy" /> : <ImageOff size={24} />}
                  </Link>
                  <div className="cart-line-body">
                    <Link className="cart-line-title" to={`/products/${encodeURIComponent(live?.slug || item.slug)}`}>{name}</Link>
                    {attrs && <span className="cart-line-attrs">{attrs}</span>}
                    {price != null && <span className="cart-line-price">{formatINR(price)}</span>}
                    {unavailable && (
                      <span className="cart-line-warning"><TriangleAlert size={14} /> {live.issue}</span>
                    )}
                    <div className="cart-line-actions">
                      <div className="quantity-control" aria-label={`Quantity for ${name}`}>
                        <button type="button" aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => setQuantity(key, item.quantity - 1)}><Minus size={15} /></button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" disabled={item.quantity >= max} onClick={() => setQuantity(key, item.quantity + 1)}><Plus size={15} /></button>
                      </div>
                      <button className="text-button cart-remove" type="button" onClick={() => removeItem(key)}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </div>
                  </div>
                  <strong className="cart-line-total">
                    {live?.available ? formatINR(live.lineTotal) : price != null ? formatINR(price * item.quantity) : ''}
                  </strong>
                </article>
              );
            })}
            {loading && !quote && <LoadingState label="Checking latest prices and stock" />}
          </div>

          <OrderSummary totals={quote?.totals} shipping={quote?.shipping} count={payableCount}>
            {blocked && (
              <p className="summary-warning" role="alert">
                Remove or reduce the unavailable items to continue.
              </p>
            )}
            <button
              className="button button-copper checkout-button"
              type="button"
              disabled={!quote || blocked || payableCount === 0}
              onClick={() => navigate('/checkout')}
            >
              Proceed to checkout
            </button>
            <p className="summary-note">Pay when your order is delivered (Cash on Delivery).</p>
            <Link className="detail-back-link" to="/products">Continue shopping</Link>
          </OrderSummary>
        </div>
      )}
    </div>
  );
}
