import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, apiGet } from '../api';
import { MAX_QUANTITY, useCart } from '../CartContext';
import { coverGradient, discountPercent, formatPrice } from '../format';
import type { ProductDetail, ProductOffer } from '../types';

type Status = 'loading' | 'ready' | 'notfound' | 'error';

// The price of an offer, with the normal price crossed out when there is a discount.
function PriceTag({ priceCents, listPrice }: { priceCents: number; listPrice: number | null }) {
  const discount = discountPercent(listPrice, priceCents);
  return (
    <div className="price-tag">
      {discount > 0 && listPrice !== null && (
        <span className="price-old">
          <s>{formatPrice(listPrice)}</s> <span className="card-discount">-{discount}%</span>
        </span>
      )}
      <span className="price-big">{formatPrice(priceCents)}</span>
    </div>
  );
}

// "Buy now" and "Add to cart" for one offer. Used by the buy box and by every offer row.
function OfferButtons({ offer }: { offer: ProductOffer }) {
  const { lines, add } = useCart();
  const navigate = useNavigate();

  const inCart = lines.find((line) => line.offer_id === offer.id)?.quantity ?? 0;
  const atLimit = inCart >= Math.min(offer.stock, MAX_QUANTITY); // can't add more

  // Buy now: make sure the offer is in the cart (once), then go to the cart.
  function buyNow() {
    if (inCart === 0) add(offer.id);
    navigate('/cart');
  }

  return (
    <div className="offer-buttons">
      <button className="btn-primary" onClick={buyNow}>Buy now</button>
      <button onClick={() => add(offer.id)} disabled={atLimit}>
        {atLimit ? `In cart (${inCart})` : inCart > 0 ? `+1 (${inCart} in cart)` : 'Add to cart'}
      </button>
    </div>
  );
}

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

  if (status === 'loading') return <p className="muted">Loading...</p>;
  if (status === 'notfound') {
    return (
      <div>
        <h1>Product not found</h1>
        <Link to="/store">Back to the store</Link>
      </div>
    );
  }
  if (status === 'error' || !product) return <p className="error">Could not load this product.</p>;

  const { offers } = product;
  const featured = offers[0]; // offers arrive sorted by price, so the first is the cheapest

  // Which platforms and regions this game is sold for, without repeats.
  const platforms = Array.from(new Set(offers.map((o) => o.platform))).join(', ');
  const regions = Array.from(new Set(offers.map((o) => o.region))).join(', ');

  return (
    <div>
      <p><Link to="/store">&larr; Back to the store</Link></p>

      <div className="product-layout">
        {/* ---- Left: cover, details and all offers ---- */}
        <div>
          <div className="product-top">
            <div className="product-cover" style={{ background: coverGradient(product.id) }}>
              {product.image_url ? <img src={product.image_url} alt={product.name} /> : <span>{product.name}</span>}
            </div>

            <div>
              <h1>{product.name}</h1>
              <div className="info-grid">
                <div className="info-item">
                  <strong>{regions || 'No region yet'}</strong>
                  <span>Region</span>
                </div>
                <div className="info-item">
                  <strong>{platforms || 'No platform yet'}</strong>
                  <span>Platform</span>
                </div>
                <div className="info-item">
                  <strong>Digital key</strong>
                  <span>Delivered right after payment</span>
                </div>
                <div className="info-item">
                  <strong>{product.release_year}</strong>
                  <span>Release year</span>
                </div>
              </div>
              <p className="product-description">{product.description}</p>
            </div>
          </div>

          <h2>Offers ({offers.length})</h2>
          {offers.length === 0 ? (
            <p>No offers available right now.</p>
          ) : (
            <div className="offer-list">
              {offers.map((offer, index) => (
                <div key={offer.id} className={index === 0 ? 'offer-row best' : 'offer-row'}>
                  <span className="avatar">{offer.seller_name.charAt(0)}</span>

                  <div className="offer-seller">
                    <strong>
                      {offer.seller_name}
                      {index === 0 && <span className="best-tag">Best price</span>}
                    </strong>
                    <small>
                      <span className="rating">★ {Number(offer.seller_rating).toFixed(1)}</span>
                      {' · '}{offer.platform} · {offer.region} · {offer.stock} in stock
                    </small>
                  </div>

                  <PriceTag priceCents={offer.price_cents} listPrice={product.list_price_cents} />
                  <OfferButtons offer={offer} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ---- Right: the featured (cheapest) offer ---- */}
        {featured && (
          <aside className="buy-box">
            <span className="buy-label">FEATURED OFFER</span>
            <PriceTag priceCents={featured.price_cents} listPrice={product.list_price_cents} />
            <p className="muted" style={{ margin: '8px 0 0' }}>
              Sold by {featured.seller_name} · {featured.platform} · {featured.region}
            </p>
            <OfferButtons offer={featured} />
            {offers.length > 1 && <p className="buy-more">+{offers.length - 1} more offers below</p>}
          </aside>
        )}
      </div>
    </div>
  );
}