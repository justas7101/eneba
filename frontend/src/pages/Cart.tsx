import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api';
import { MAX_QUANTITY, useCart } from '../CartContext';
import { formatPrice } from '../format';
import type { CartOffer } from '../types';

export default function Cart() {
  const { lines, setQuantity, remove } = useCart();
  const [offers, setOffers] = useState<CartOffer[] | null>(null); // null = not loaded yet
  const [error, setError] = useState('');

  // Which offers are in the cart, e.g. "1,4". Changing a quantity doesn't change
  // this text, so quantity changes don't trigger a reload.
  const ids = lines.map((line) => line.offer_id).sort((a, b) => a - b).join(',');

  // Ask the backend for the current price and stock of the offers in the cart.
  useEffect(() => {
    if (!ids) {
      setOffers([]);
      return;
    }
    let cancelled = false;
    apiGet<{ items: CartOffer[] }>('/api/offers?ids=' + ids)
      .then((data) => {
        if (!cancelled) {
          setOffers(data.items);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your cart.');
      });
    return () => {
      cancelled = true;
    };
  }, [ids]);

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

  if (error) return <p>{error}</p>;
  if (lines.length === 0) {
    return (
      <div>
        <h1>Your cart</h1>
        <p>Your cart is empty.</p>
        <Link to="/store">Browse the store</Link>
      </div>
    );
  }
  if (!offers) return <p>Loading...</p>;

  // Only offers that still exist and have stock count towards the total.
  const isAvailable = (offerId: number) => {
    const offer = offers.find((o) => o.id === offerId);
    return offer !== undefined && offer.stock > 0;
  };
  const total = lines.reduce((sum, line) => {
    const offer = offers.find((o) => o.id === line.offer_id);
    return offer && offer.stock > 0 ? sum + offer.price_cents * line.quantity : sum;
  }, 0);
  const hasAvailable = lines.some((line) => isAvailable(line.offer_id));

  return (
    <div>
      <h1>Your cart</h1>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '2px solid #ccc' }}>
            <th>Game</th>
            <th>Price</th>
            <th>Quantity</th>
            <th>Subtotal</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const offer = offers.find((o) => o.id === line.offer_id);

            // Offer deleted or sold out since it was added to the cart.
            if (!offer || offer.stock === 0) {
              return (
                <tr key={line.offer_id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td colSpan={4} style={{ padding: '8px 0' }}>
                    This offer is no longer available.
                  </td>
                  <td><button onClick={() => remove(line.offer_id)}>Remove</button></td>
                </tr>
              );
            }

            const maxQuantity = Math.min(offer.stock, MAX_QUANTITY);
            return (
              <tr key={line.offer_id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '8px 0' }}>
                  <Link to={`/product/${offer.product_id}`}>{offer.product_name}</Link>
                  <br />
                  <small>{offer.platform} · {offer.region} · sold by {offer.seller_name}</small>
                </td>
                <td>{formatPrice(offer.price_cents)}</td>
                <td>
                  <button
                    disabled={line.quantity <= 1}
                    onClick={() => setQuantity(line.offer_id, line.quantity - 1)}
                  >
                    -
                  </button>{' '}
                  {line.quantity}{' '}
                  <button
                    disabled={line.quantity >= maxQuantity}
                    onClick={() => setQuantity(line.offer_id, line.quantity + 1)}
                  >
                    +
                  </button>
                </td>
                <td>{formatPrice(offer.price_cents * line.quantity)}</td>
                <td><button onClick={() => remove(line.offer_id)}>Remove</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Total: {formatPrice(total)}</h2>

      {hasAvailable && <Link to="/checkout">Go to checkout</Link>}
    </div>
  );
}