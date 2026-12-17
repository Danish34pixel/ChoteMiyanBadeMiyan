import { formatINR } from '../lib/site.js';

export default function OrderSummary({ totals, shipping, children, title = 'Order summary', count }) {
  const freeAt = shipping?.freeThreshold;
  const missing = freeAt > 0 && totals ? freeAt - totals.subtotal : 0;
  return (
    <aside className="order-summary" aria-label={title}>
      <h2>{title}</h2>
      {totals ? (
        <dl>
          <div><dt>Subtotal{count ? ` (${count} item${count === 1 ? '' : 's'})` : ''}</dt><dd>{formatINR(totals.subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{totals.shippingFee > 0 ? formatINR(totals.shippingFee) : 'Free'}</dd></div>
          <div className="order-summary-total"><dt>Total</dt><dd>{formatINR(totals.total)}</dd></div>
        </dl>
      ) : (
        <p className="muted-note">Calculating…</p>
      )}
      {totals && missing > 0 && totals.shippingFee > 0 && (
        <p className="free-ship-note">Add {formatINR(missing)} more for free delivery.</p>
      )}
      {children}
    </aside>
  );
}
