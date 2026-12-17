import { useState } from 'react';
import { CheckCircle2, PackageOpen } from 'lucide-react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/Feedback.jsx';
import Pagination from '../components/Pagination.jsx';
import Seo from '../components/Seo.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { useAuthedData } from '../hooks/use-authed-data.js';
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, attributeText, formatDate } from '../lib/orders.js';
import { formatINR } from '../lib/site.js';

function StatusPill({ status }) {
  return <span className={`order-pill order-${status}`}>{ORDER_STATUS_LABEL[status] || status}</span>;
}

function RequireCustomer({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  return (
    <RequireCustomer>
      <OrdersList page={page} onPage={(p) => setParams({ page: String(p) })} />
    </RequireCustomer>
  );
}

function OrdersList({ page, onPage }) {
  const { data, loading, error } = useAuthedData(`/customer/orders?page=${page}&limit=10`);
  return (
    <div className="page-shell inner-page orders-page">
      <Seo title="My Orders" description="Your orders." noindex />
      <div className="page-intro page-intro-compact">
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1>My orders</h1>
      </div>
      {loading ? <LoadingState label="Loading your orders" /> : error ? <ErrorState error={error} /> : !data.orders.length ? (
        <div className="cart-empty">
          <PackageOpen size={40} strokeWidth={1.3} />
          <p>You haven’t placed any orders yet.</p>
          <Link className="button button-dark" to="/products">Start shopping</Link>
        </div>
      ) : (
        <>
          <ul className="order-list">
            {data.orders.map((o) => (
              <li key={o._id}>
                <Link className="order-row" to={`/orders/${o._id}`}>
                  <span>
                    <strong>{o.orderNumber}</strong>
                    <small>{formatDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)</small>
                  </span>
                  <StatusPill status={o.status} />
                  <b>{formatINR(o.total)}</b>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={onPage} />
        </>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  return <RequireCustomer><OrderDetail /></RequireCustomer>;
}

function OrderDetail() {
  const { orderId } = useParams();
  const location = useLocation();
  const { authRequest } = useAuth();
  const { data, loading, error, setData } = useAuthedData(`/customer/orders/${orderId}`);
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const order = data?.order;

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return;
    setCancelling(true);
    setCancelError('');
    try {
      const r = await authRequest(`/customer/orders/${orderId}/cancel`, { method: 'POST' });
      setData({ order: r.data.order });
    } catch (e) {
      setCancelError(e.message);
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return <div className="page-shell inner-page"><LoadingState label="Loading your order" /></div>;
  if (error) return <div className="page-shell inner-page"><Seo title="Order" description="Order" noindex /><ErrorState error={error} /></div>;

  return (
    <div className="page-shell inner-page order-detail">
      <Seo title={`Order ${order.orderNumber}`} description="Order details." noindex />
      {location.state?.justPlaced && (
        <div className="order-success" role="status">
          <CheckCircle2 size={30} />
          <div>
            <h2>Thank you! Your order is placed.</h2>
            <p>Order <strong>{order.orderNumber}</strong>. Please keep {formatINR(order.total)} ready for Cash on Delivery.</p>
          </div>
        </div>
      )}
      <div className="page-intro page-intro-compact">
        <span className="eyebrow">ORDER {order.orderNumber}</span>
        <h1>Order details</h1>
        <p>Placed {formatDate(order.createdAt)} · <StatusPill status={order.status} /></p>
      </div>
      <div className="cart-layout">
        <div className="checkout-steps">
          <section className="checkout-card">
            <h2>Items</h2>
            <ul className="review-lines">
              {order.items.map((i) => (
                <li key={`${i.productId}-${i.variantId}`}>
                  {i.image && <img src={i.image} alt="" width="56" height="56" />}
                  <span>
                    <Link to={`/products/${encodeURIComponent(i.slug)}`}><strong>{i.name}</strong></Link>
                    {attributeText(i.attributes) && <small>{attributeText(i.attributes)}</small>}
                    <small>{formatINR(i.unitPrice)} × {i.quantity}</small>
                  </span>
                  <b>{formatINR(i.lineTotal)}</b>
                </li>
              ))}
            </ul>
          </section>
          <section className="checkout-card">
            <h2>Delivery address</h2>
            <p className="plain-address">
              <strong>{order.shippingAddress.name}</strong><br />
              {order.shippingAddress.addressLine}<br />
              {order.shippingAddress.city}, {order.shippingAddress.state} – {order.shippingAddress.pinCode}<br />
              {order.shippingAddress.mobile}
            </p>
          </section>
          <section className="checkout-card">
            <h2>Progress</h2>
            <ol className="timeline">
              {order.statusHistory.map((h, idx) => (
                <li key={idx}><strong>{ORDER_STATUS_LABEL[h.status]}</strong><small>{formatDate(h.at)}</small></li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="order-summary">
          <h2>Payment</h2>
          <dl>
            <div><dt>Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>{order.shippingFee > 0 ? formatINR(order.shippingFee) : 'Free'}</dd></div>
            <div className="order-summary-total"><dt>Total</dt><dd>{formatINR(order.total)}</dd></div>
          </dl>
          <p className="summary-note">{PAYMENT_LABEL[order.paymentMethod]} · {order.paymentStatus === 'paid' ? 'Paid' : 'Payment due on delivery'}</p>
          {['placed', 'confirmed'].includes(order.status) && (
            <button className="button button-dark" type="button" onClick={cancel} disabled={cancelling}>
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </button>
          )}
          {cancelError && <p className="summary-warning" role="alert">{cancelError}</p>}
          <Link className="detail-back-link" to="/orders">All orders</Link>
        </aside>
      </div>
    </div>
  );
}
