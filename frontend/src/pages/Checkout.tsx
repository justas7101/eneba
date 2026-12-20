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

  if (loadError) return <p>{loadError}</p>;
  if (lines.length === 0) {
    return (
      <div>
        <h1>Checkout</h1>
        <p>Your cart is empty.</p>
        <Link to="/store">Browse the store</Link>
      </div>
    );
  }
  if (!offers) return <p>Loading...</p>;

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

      {/* ---- Order summary ---- */}
      <ul>
        {rows.map(({ line, offer }) => (
          <li key={line.offer_id}>
            {offer
              ? `${line.quantity} × ${offer.product_name} (${offer.platform}, ${offer.region}) — ${formatPrice(offer.price_cents * line.quantity)}`
              : 'An item in your cart is no longer available'}
          </li>
        ))}
      </ul>
      <h2>Total: {formatPrice(total)}</h2>

      {problem && (
        <p role="alert" style={{ color: 'crimson' }}>
          Some items are no longer available in this quantity. <Link to="/cart">Review your cart</Link>
        </p>
      )}

      {/* ---- Payment (simulated) ---- */}
      <h2>Payment</h2>
      <p>
        <small>
          Test mode, no real money. Card <code>4242 4242 4242 4242</code> succeeds,
          <code> 4000 0000 0000 0002</code> is declined. Use any future expiry date and any 3-digit code.
        </small>
      </p>

      <form onSubmit={pay} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 360 }}>
        <label>
          Card number
          <input
            required
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          Expiry (MM/YY)
          <input
            required
            autoComplete="cc-exp"
            placeholder="12/30"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          Security code
          <input
            required
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder="123"
            value={cvc}
            onChange={(e) => setCvc(e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>

        {error && <p role="alert" style={{ color: 'crimson', margin: 0 }}>{error}</p>}

        <button type="submit" disabled={busy || problem}>
          {busy ? 'Processing...' : `Pay ${formatPrice(total)}`}
        </button>
      </form>
    </div>
  );
}