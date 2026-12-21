import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiPost } from '../api';
import { useCart } from '../CartContext';
import { formatPrice } from '../format';
import { useCartOffers } from '../useCartOffers';

export default function Checkout() {
  const { lines, clear } = useCart();
  const { offers, error: loadError } = useCartOffers(lines);
  const navigate = useNavigate();

  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loadError) return <p className="error">{loadError}</p>;
  if (lines.length === 0) {
    return (
      <div>
        <h1>Checkout</h1>
        <p>Your cart is empty.</p>
        <Link to="/store" className="btn-primary">Browse the store</Link>
      </div>
    );
  }
  if (!offers) return <p className="muted">Loading...</p>;

  // Pair every cart line with its live offer details.
  const rows = lines.map((line) => ({
    line,
    offer: offers.find((o) => o.id === line.offer_id),
  }));

  // Can't pay if something vanished or there isn't enough stock any more.
  const problem = rows.some(({ line, offer }) => !offer || offer.stock < line.quantity);

  const total = rows.reduce(
    (sum, { line, offer }) => (offer ? sum + offer.price_cents * line.quantity : sum),
    0
  );

  async function pay(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await apiPost<{ order_id: number }>('/api/checkout', {
        items: lines, // only ids and quantities: the server looks up prices itself
        card: { number, expiry, cvc },
      });
      navigate(`/orders/${data.order_id}`, { state: { justPaid: true } });
      clear(); // the cart has been turned into an order
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
      setBusy(false);
    }
  }

  return (
    <div>
      <h1>Checkout</h1>

      <div className="cart-layout">
        {/* ---- Left: payment form (simulated) ---- */}
        <form onSubmit={pay} className="panel form-stack">
          <h2>Payment</h2>
          <p className="muted" style={{ margin: 0 }}>
            Test mode, no real money. Card <code>4242 4242 4242 4242</code> succeeds,{' '}
            <code>4000 0000 0000 0002</code> is declined. Use any future expiry date and any 3-digit code.
          </p>

          <label className="field">
            <span>Card number</span>
            <input
              required
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="4242 4242 4242 4242"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </label>

          <div className="two-cols">
            <label className="field">
              <span>Expiry (MM/YY)</span>
              <input
                required
                autoComplete="cc-exp"
                placeholder="12/30"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Security code</span>
              <input
                required
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="123"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
              />
            </label>
          </div>

          {error && <p role="alert" className="error">{error}</p>}

          <button type="submit" disabled={busy || problem}>
            {busy ? 'Processing...' : `Pay ${formatPrice(total)}`}
          </button>
        </form>

        {/* ---- Right: order summary ---- */}
        <aside className="summary">
          <h2>Order summary</h2>

          {rows.map(({ line, offer }) => (
            <div key={line.offer_id} className="summary-row">
              {offer ? (
                <>
                  <span>{line.quantity} × {offer.product_name}</span>
                  <span>{formatPrice(offer.price_cents * line.quantity)}</span>
                </>
              ) : (
                <span>An item in your cart is no longer available</span>
              )}
            </div>
          ))}

          <div className="summary-row summary-total"><span>Total</span><span>{formatPrice(total)}</span></div>

          {problem && (
            <p role="alert" className="error">
              Some items are no longer available in this quantity. <Link to="/cart">Review your cart</Link>
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}