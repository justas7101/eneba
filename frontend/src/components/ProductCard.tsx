import { Link } from 'react-router-dom';
import { formatPrice } from '../format';

// The fields a card can show. The Store fills `offer_count`, best sellers fill `sold`,
// deals fill the two discount fields. Whatever is missing is simply not shown.
interface CardProduct {
  id: number;
  name: string;
  image_url: string | null;
  price_cents: number;        // cheapest in-stock offer
  list_price_cents?: number;
  discount_percent?: number;
  sold?: number;
  offer_count?: number;
}

export default function ProductCard({ product }: { product: CardProduct }) {
  // No cover images yet, so every card gets its own gradient. The hue comes from the
  // product id, so a game always keeps the same color.
  const hue = (product.id * 67) % 360;
  const gradient = `linear-gradient(160deg, hsl(${hue} 55% 38%), hsl(${(hue + 50) % 360} 60% 18%))`;

  return (
    <Link to={`/product/${product.id}`} className="card">
      <div className="card-cover" style={{ background: gradient }}>
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} />
        ) : (
          <span>{product.name}</span>
        )}
      </div>

      <div className="card-body">
        <h3 className="card-title">{product.name}</h3>

        <span className="card-from">
          From
          {/* Deals: show the normal price crossed out, with the discount next to it. */}
          {product.discount_percent !== undefined && product.list_price_cents !== undefined && (
            <>
              <s>{formatPrice(product.list_price_cents)}</s>
              <span className="card-discount">-{product.discount_percent}%</span>
            </>
          )}
        </span>

        <span className="card-price">{formatPrice(product.price_cents)}</span>

        {product.offer_count !== undefined && (
          <span className="card-note">{product.offer_count} offer(s)</span>
        )}
        {product.sold !== undefined && product.sold > 0 && (
          <span className="card-note">{product.sold} sold</span>
        )}
      </div>
    </Link>
  );
}