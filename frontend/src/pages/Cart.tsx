import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MAX_QUANTITY, useCart } from '../CartContext';
import { coverGradient, formatPrice } from '../format';
import { useCartOffers } from '../useCartOffers';

export default function Cart() {
  const { lines, setQuantity, remove } = useCart();
  const { offers, error } = useCartOffers(lines);

  // If stock dropped below the quantity in the cart, lower the quantity to match.
  useEffect(() => {
    if (!offers) return;
    for (const line of lines) {
      const offer = offers.find((o) => o.id === line.offer_id);
      if (offer && offer.stock > 0 && line.quantity > offer.stock) {
        setQuantity(line.offer_id, offer.stock);
      }
    }
  }, [offers, lines]);

  if (error) return <p className="error">{error}</p>;
  if (lines.length === 0) {
    return (
      <div>
        <h1>Your cart</h1>
        <p>Your cart is empty.</p>
        <Link to="/store" className="btn-primary">Browse the store</Link>
      </div>
    );
  }
  if (!offers) return <p className="muted">Loading...</p>;

  // Only offers that still exist and have stock count towards the total.
  let total = 0;
  let itemCount = 0;
  for (const line of lines) {
    const offer = offers.find((o) => o.id === line.offer_id);
    if (offer && offer.stock > 0) {
      total += offer.price_cents * line.quantity;
      itemCount += line.quantity;
    }
  }

  return (
    <div>
      <h1>Your cart</h1>

      <div className="cart-layout">
        {/* ---- Left: one row per cart line ---- */}
        <div className="cart-lines">
          {lines.map((line) => {
            const offer = offers.find((o) => o.id === line.offer_id);

            // Offer deleted or sold out since it was added to the cart.
            if (!offer || offer.stock === 0) {
              return (
                <div key={line.offer_id} className="cart-line">
                  <div className="cart-line-info">This offer is no longer available.</div>
                  <button onClick={() => remove(line.offer_id)}>Remove</button>
                </div>
              );
            }

            const maxQuantity = Math.min(offer.stock, MAX_QUANTITY);
            return (
              <div key={line.offer_id} className="cart-line">
                <div className="cart-thumb" style={{ background: coverGradient(offer.product_id) }} />

                <div className="cart-line-info">
                  <Link to={`/product/${offer.product_id}`}>{offer.product_name}</Link>
                  <small>{offer.platform} · {offer.region} · sold by {offer.seller_name}</small>
                  <small>{formatPrice(offer.price_cents)} each</small>
                </div>

                <div className="qty">
                  <button
                    disabled={line.quantity <= 1}
                    onClick={() => setQuantity(line.offer_id, line.quantity - 1)}
                  >
                    -
                  </button>
                  <span>{line.quantity}</span>
                  <button
                    disabled={line.quantity >= maxQuantity}
                    onClick={() => setQuantity(line.offer_id, line.quantity + 1)}
                  >
                    +
                  </button>
                </div>

                <div className="line-total">{formatPrice(offer.price_cents * line.quantity)}</div>
                <button onClick={() => remove(line.offer_id)}>Remove</button>
              </div>
            );
          })}
        </div>

        {/* ---- Right: summary ---- */}
        <aside className="summary">
          <h2>Summary</h2>
          <div className="summary-row"><span>Items</span><span>{itemCount}</span></div>
          <div className="summary-row summary-total"><span>Total</span><span>{formatPrice(total)}</span></div>
          {itemCount > 0 && <Link to="/checkout" className="btn-primary">Go to checkout</Link>}
        </aside>
      </div>
    </div>
  );
}