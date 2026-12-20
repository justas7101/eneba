import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError, apiGet } from '../api';
import { formatPrice } from '../format';
import { MAX_QUANTITY, useCart } from '../CartContext';
import type { ProductDetail, ProductOffer } from '../types';

type Status = 'loading' | 'ready' | 'notfound' | 'error';

export default function ProductPage() {
  const { id } = useParams(); // the ":id" part of /product/:id
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  // Load the product whenever the id in the URL changes.
  useEffect(() => {
    let cancelled = false; // ignore the answer if we left the page or changed product
    setStatus('loading');

    apiGet<ProductDetail>(`/api/products/${id}`)
      .then((data) => {
        if (cancelled) return;
        setProduct(data);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        // 404 = no such product; anything else = something broke.
        setStatus(err instanceof ApiError && err.status === 404 ? 'notfound' : 'error');
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === 'loading') return <p>Loading...</p>;
  if (status === 'notfound') {
    return (
      <div>
        <h1>Product not found</h1>
        <Link to="/store">Back to the store</Link>
      </div>
    );
  }
  if (status === 'error' || !product) return <p>Could not load this product.</p>;

  return (
    <div>
      <p><Link to="/store">&larr; Back to the store</Link></p>

      {/* ---- Product details ---- */}
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {/* Placeholder until we have cover images */}
        <div style={{ width: 260, height: 340, background: '#ddd', borderRadius: 8 }} />
        <div style={{ flex: 1, minWidth: 260 }}>
          <h1>{product.name}</h1>
          <p>Released: {product.release_year}</p>
          <p>{product.description}</p>
        </div>
      </div>

      {/* ---- Offers from sellers ---- */}
      <h2>Offers ({product.offers.length})</h2>

      {product.offers.length === 0 ? (
        <p>No offers available right now.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid #ccc' }}>
              <th>Seller</th>
              <th>Platform</th>
              <th>Region</th>
              <th>In stock</th>
              <th>Price</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {product.offers.map((offer, index) => (
              <tr key={offer.id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '8px 0' }}>
                  {offer.seller_name} ({Number(offer.seller_rating).toFixed(1)}/5)
                </td>
                <td>{offer.platform}</td>
                <td>{offer.region}</td>
                <td>{offer.stock}</td>
                <td>
                  <strong>{formatPrice(offer.price_cents)}</strong>
                  {/* Offers arrive sorted by price, so the first one is the cheapest. */}
                  {index === 0 && <span> (Best price)</span>}
                </td>
                <td>
                  <AddToCart offer={offer} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// The button in each offer row. It reads the cart to show how many are already in it.
function AddToCart({ offer }: { offer: ProductOffer }) {
  const { lines, add } = useCart();
  const inCart = lines.find((line) => line.offer_id === offer.id)?.quantity ?? 0;
  const atLimit = inCart >= Math.min(offer.stock, MAX_QUANTITY); // can't add more

  return (
    <button onClick={() => add(offer.id)} disabled={atLimit}>
      {atLimit ? `In cart (${inCart})` : inCart > 0 ? `Add another (${inCart} in cart)` : 'Add to cart'}
    </button>
  );
}