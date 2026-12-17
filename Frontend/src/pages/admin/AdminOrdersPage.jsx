import { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, CircleAlert, LoaderCircle, ReceiptText, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { NEXT_STATUSES, ORDER_STATUS_LABEL, PAYMENT_LABEL, attributeText, formatDate } from '../../lib/orders.js';
import { formatINR } from '../../lib/site.js';

const LIMIT = 20;

export default function AdminOrdersPage() {
  const { adminRequest } = useAuth();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(LIMIT), ...(status ? { status } : {}) });
      const r = await adminRequest(`/admin/orders?${qs}`);
      setData(r.data);
    } catch (e) {
      setError(e.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, [adminRequest, page, status]);

  useEffect(() => { load(); }, [load]);

  async function move(order, next) {
    if (next === 'cancelled' && !window.confirm(`Cancel ${order.orderNumber}? Stock will be returned to inventory.`)) return;
    setBusy(order._id);
    setError('');
    try {
      const r = await adminRequest(`/admin/orders/${order._id}/status`, { method: 'PATCH', body: { status: next } });
      setData((d) => ({ ...d, orders: d.orders.map((o) => (o._id === order._id ? r.data.order : o)) }));
    } catch (e) {
      setError(e.message || 'Could not update the order.');
    } finally {
      setBusy('');
    }
  }

  const orders = data?.orders ?? [];
  const pages = data?.pagination?.pages ?? 1;

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">SALES</span>
          <h1>Orders</h1>
          <p>Review new orders and move them through confirmation, shipping and delivery.</p>
        </div>
      </div>
      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <CircleAlert size={18} /><span>{error}</span>
          <button type="button" onClick={load}>Retry</button>
        </div>
      )}
      <section className="admin-panel admin-table-panel">
        <div className="admin-toolbar">
          <label className="admin-filter-control">
            <SlidersHorizontal size={16} />
            <span>Status</span>
            <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All orders</option>
              {Object.entries(ORDER_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col" />
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Items</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="admin-table-message" colSpan="6"><LoaderCircle className="admin-spin" size={19} /> Loading orders…</td></tr>
              ) : orders.length ? orders.map((o) => (
                <Fragment key={o._id}>
                  <tr>
                    <td>
                      <button className="admin-icon-button" type="button" aria-expanded={open === o._id} aria-label={`Toggle details for ${o.orderNumber}`} onClick={() => setOpen(open === o._id ? null : o._id)}>
                        {open === o._id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </td>
                    <td><strong className="admin-mono">{o.orderNumber}</strong><small className="admin-table-subtext">{formatDate(o.createdAt)}</small></td>
                    <td>{o.shippingAddress.name}<small className="admin-table-subtext">{o.shippingAddress.mobile}</small></td>
                    <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td><span className="admin-price">{formatINR(o.total)}</span><small className="admin-table-subtext">{o.paymentStatus === 'paid' ? 'Paid' : 'COD pending'}</small></td>
                    <td><span className={`order-pill order-${o.status}`}>{ORDER_STATUS_LABEL[o.status]}</span></td>
                  </tr>
                  {open === o._id && (
                    <tr className="admin-order-detail">
                      <td colSpan="6">
                        <div className="admin-order-grid">
                          <div>
                            <h3>Items</h3>
                            <ul>
                              {o.items.map((i) => (
                                <li key={`${i.productId}-${i.variantId}`}>
                                  {i.name} <small>{attributeText(i.attributes)} · {i.sku}</small> — {i.quantity} × {formatINR(i.unitPrice)} = <b>{formatINR(i.lineTotal)}</b>
                                </li>
                              ))}
                            </ul>
                            <p>Subtotal {formatINR(o.subtotal)} · Delivery {o.shippingFee ? formatINR(o.shippingFee) : 'Free'} · <b>Total {formatINR(o.total)}</b> · {PAYMENT_LABEL[o.paymentMethod]}</p>
                            {o.customerNote && <p><em>Customer note:</em> {o.customerNote}</p>}
                          </div>
                          <div>
                            <h3>Deliver to</h3>
                            <p>{o.shippingAddress.name}<br />{o.shippingAddress.addressLine}<br />{o.shippingAddress.city}, {o.shippingAddress.state} – {o.shippingAddress.pinCode}<br />{o.shippingAddress.mobile}</p>
                            <h3>Update status</h3>
                            <div className="admin-order-actions">
                              {NEXT_STATUSES[o.status].length ? NEXT_STATUSES[o.status].map((next) => (
                                <button key={next} type="button" disabled={busy === o._id} className={`admin-button ${next === 'cancelled' ? 'admin-button-danger' : 'admin-button-primary'}`} onClick={() => move(o, next)}>
                                  {busy === o._id ? '…' : `Mark ${ORDER_STATUS_LABEL[next].toLowerCase()}`}
                                </button>
                              )) : <span className="admin-table-subtext">No further actions.</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )) : (
                <tr>
                  <td className="admin-table-empty" colSpan="6">
                    <ReceiptText size={28} />
                    <strong>No orders yet</strong>
                    <span>Orders placed by customers will appear here.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="admin-pagination">
            <button type="button" className="admin-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button type="button" className="admin-button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}
