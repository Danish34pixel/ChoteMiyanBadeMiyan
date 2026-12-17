import { useEffect, useRef, useState } from 'react';
import { Banknote, LoaderCircle, MapPin, Plus } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/Feedback.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import Seo from '../components/Seo.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { lineKey, useCart } from '../cart/CartContext.jsx';
import { useCartQuote } from '../cart/use-cart-quote.js';
import { attributeText } from '../lib/orders.js';
import { formatINR } from '../lib/site.js';

const emptyAddress = { name: '', mobile: '', pinCode: '', city: '', state: '', addressLine: '' };

const addrId = (a) => a?.id ?? a?._id ?? '';

function normalizeMobile(value) {
  const v = value.replace(/[\s-]/g, '');
  return /^\d{10}$/.test(v) ? `+91${v}` : v;
}

function AddressForm({ onSaved, onCancel, authRequest }) {
  const [form, setForm] = useState(emptyAddress);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const body = { ...form, name: form.name.trim(), mobile: normalizeMobile(form.mobile), city: form.city.trim(), state: form.state.trim(), addressLine: form.addressLine.trim() };
    if (!/^\+[1-9]\d{7,14}$/.test(body.mobile)) return setError('Enter a valid mobile number (10 digits, or with country code).');
    if (!/^\d{6}$/.test(body.pinCode)) return setError('PIN code must be 6 digits.');
    setSaving(true);
    setError('');
    try {
      const response = await authRequest('/customer/me/addresses', { method: 'POST', body });
      onSaved(response.data.address);
    } catch (e) {
      setError(e.message || 'Could not save the address.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="address-form" onSubmit={submit}>
      <label>Full name<input required maxLength={100} autoComplete="name" value={form.name} onChange={set('name')} /></label>
      <label>Mobile number<input required inputMode="tel" autoComplete="tel" placeholder="9876543210" value={form.mobile} onChange={set('mobile')} /></label>
      <label className="span-2">Address<textarea required rows={2} maxLength={500} autoComplete="street-address" placeholder="House no., street, area" value={form.addressLine} onChange={set('addressLine')} /></label>
      <label>City<input required maxLength={100} autoComplete="address-level2" value={form.city} onChange={set('city')} /></label>
      <label>State<input required maxLength={100} autoComplete="address-level1" value={form.state} onChange={set('state')} /></label>
      <label>PIN code<input required inputMode="numeric" maxLength={6} autoComplete="postal-code" value={form.pinCode} onChange={set('pinCode')} /></label>
      {error && <p className="auth-message auth-message-error span-2" role="alert">{error}</p>}
      <div className="address-form-actions span-2">
        <button className="button button-dark" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save address'}</button>
        {onCancel && <button className="text-button" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  const { user, authRequest } = useAuth();
  const { items, clear } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const { quote, loading, error: quoteError } = useCartQuote(items);
  const [addresses, setAddresses] = useState(null);
  const [addressError, setAddressError] = useState(null);
  const [addressId, setAddressId] = useState('');
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(crypto.randomUUID());
  const placedRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    authRequest('/customer/me/addresses')
      .then((r) => {
        if (!alive) return;
        setAddresses(r.data.addresses);
        setAddressId((current) => current || addrId(r.data.addresses[0]));
        if (!r.data.addresses.length) setAdding(true);
      })
      .catch((e) => alive && setAddressError(e));
    return () => { alive = false; };
  }, [user, authRequest]);

  if (!user) return <Navigate to="/login" replace state={{ from: location, message: 'Sign in to complete your order.' }} />;
  if (user.role !== 'customer') {
    return <div className="page-shell inner-page"><ErrorState error={new Error('Please sign in with a customer account to place an order.')} /></div>;
  }
  if (!items.length && !placedRef.current) return <Navigate to="/cart" replace />;

  const blocked = quote?.items.some((l) => !l.available);

  async function placeOrder() {
    if (placing) return;
    setPlacing(true);
    setError('');
    try {
      const response = await authRequest('/customer/orders', {
        method: 'POST',
        body: {
          items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId: variantId || null, quantity })),
          addressId,
          paymentMethod: 'cod',
          customerNote: note.trim() || undefined,
          clientRequestId: requestId.current,
        },
      });
      placedRef.current = true;
      clear();
      navigate(`/orders/${response.data.order._id}`, { replace: true, state: { justPlaced: true } });
    } catch (e) {
      setError(e.message || 'We could not place your order.');
      setPlacing(false);
    }
  }

  return (
    <div className="page-shell inner-page checkout-page">
      <Seo title="Checkout" description="Complete your order." noindex />
      <div className="page-intro page-intro-compact">
        <span className="eyebrow">CHECKOUT</span>
        <h1>Almost there, {user.name?.split(' ')[0]}</h1>
      </div>
      <div className="cart-layout">
        <div className="checkout-steps">
          <section className="checkout-card">
            <h2><MapPin size={18} /> Delivery address</h2>
            {addressError ? <ErrorState error={addressError} /> : !addresses ? <LoadingState label="Loading your addresses" /> : (
              <>
                <div className="address-list" role="radiogroup" aria-label="Delivery address">
                  {addresses.map((a) => (
                    <label key={addrId(a)} className={`address-card${addressId === addrId(a) ? ' address-selected' : ''}`}>
                      <input type="radio" name="address" checked={addressId === addrId(a)} onChange={() => setAddressId(addrId(a))} />
                      <span>
                        <strong>{a.name}</strong>
                        <span>{a.addressLine}, {a.city}, {a.state} – {a.pinCode}</span>
                        <small>{a.mobile}</small>
                      </span>
                    </label>
                  ))}
                </div>
                {adding ? (
                  <AddressForm
                    authRequest={authRequest}
                    onCancel={addresses.length ? () => setAdding(false) : undefined}
                    onSaved={(a) => { setAddresses((list) => [...list, a]); setAddressId(addrId(a)); setAdding(false); }}
                  />
                ) : (
                  <button className="text-button add-address" type="button" onClick={() => setAdding(true)}><Plus size={15} /> Add a new address</button>
                )}
              </>
            )}
          </section>

          <section className="checkout-card">
            <h2><Banknote size={18} /> Payment</h2>
            <label className="address-card address-selected">
              <input type="radio" name="payment" checked readOnly />
              <span><strong>Cash on Delivery</strong><span>Pay in cash when your order arrives.</span></span>
            </label>
            <label className="note-field">Order note (optional)
              <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything we should know?" />
            </label>
          </section>

          <section className="checkout-card">
            <h2>Review items</h2>
            {loading && !quote ? <LoadingState label="Checking latest prices and stock" /> : quoteError ? <ErrorState error={quoteError} /> : (
              <ul className="review-lines">
                {quote?.items.map((l) => (
                  <li key={lineKey(l)} className={l.available ? '' : 'review-issue'}>
                    {l.image && <img src={l.image} alt="" width="56" height="56" />}
                    <span>
                      <strong>{l.name}</strong>
                      {attributeText(l.attributes) && <small>{attributeText(l.attributes)}</small>}
                      <small>Qty {l.quantity}{!l.available && l.issue ? ` · ${l.issue}` : ''}</small>
                    </span>
                    {l.available && <b>{formatINR(l.lineTotal)}</b>}
                  </li>
                ))}
              </ul>
            )}
            <Link className="detail-back-link" to="/cart">Edit bag</Link>
          </section>
        </div>

        <OrderSummary totals={quote?.totals} shipping={quote?.shipping}>
          {blocked && <p className="summary-warning" role="alert">Some items are unavailable. <Link to="/cart">Update your bag</Link>.</p>}
          {error && <p className="summary-warning" role="alert">{error}</p>}
          <button
            className="button button-copper checkout-button"
            type="button"
            disabled={placing || !quote || blocked || !addressId}
            onClick={placeOrder}
          >
            {placing ? <><LoaderCircle className="auth-spinner" size={17} /> Placing order…</> : `Place order${quote ? ` · ${formatINR(quote.totals.total)}` : ''}`}
          </button>
          <p className="summary-note">By placing your order you agree to our <Link to="/terms-and-conditions">Terms</Link>.</p>
        </OrderSummary>
      </div>
    </div>
  );
}
