import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api';
import { formatPrice } from '../format';
import type { Banner, HomeProduct } from '../types';

// One homepage block. It loads its OWN data from its OWN endpoint, so the page is
// just a list of blocks, and one failing endpoint can't break the others.
// <T> is the type of one item the endpoint returns; `render` turns the items into JSX.
function Block<T>({ title, path, render }: {
  title?: string;
  path: string;
  render: (items: T[]) => ReactNode;
}) {
  const [items, setItems] = useState<T[] | null>(null); // null = still loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiGet<{ items: T[] }>(path)
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  // A block with nothing to show hides itself completely.
  if (items && items.length === 0) return null;

  return (
    <section style={{ marginBottom: 32 }}>
      {title && <h2>{title}</h2>}
      {failed && <p>Could not load this section.</p>}
      {!failed && !items && <p>Loading...</p>}
      {items && render(items)}
    </section>
  );
}

// A small product card used by the product blocks.
function ProductTile({ product }: { product: HomeProduct }) {
  return (
    <Link to={`/product/${product.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div style={{ border: '1px solid #ccc', borderRadius: 8, padding: 12 }}>
        {/* Placeholder until we have cover images */}
        <div style={{ height: 100, background: '#ddd', borderRadius: 4 }} />
        <h3>{product.name}</h3>

        {/* Deals have a discount: show the old price crossed out. */}
        {product.discount_percent !== undefined && product.list_price_cents !== undefined && (
          <p style={{ margin: 0 }}>
            <s>{formatPrice(product.list_price_cents)}</s> <strong>-{product.discount_percent}%</strong>
          </p>
        )}

        <p><strong>From {formatPrice(product.price_cents)}</strong></p>

        {product.sold !== undefined && product.sold > 0 && <small>{product.sold} sold</small>}
      </div>
    </Link>
  );
}

// The same grid as the Store page.
function ProductGrid({ products }: { products: HomeProduct[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
      {products.map((product) => (
        <ProductTile key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div>
      {/* Block 1: banners, from the "banners" table */}
      <Block<Banner>
        path="/api/home/banners"
        render={(banners) => (
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {banners.map((banner) => (
              <Link
                key={banner.id}
                to={banner.link_url}
                style={{ flex: '1 1 300px', textDecoration: 'none', color: 'inherit' }}
              >
                <div style={{ border: '1px solid #ccc', borderRadius: 8, padding: 24, background: '#f3f3f3' }}>
                  <h2 style={{ margin: 0 }}>{banner.title}</h2>
                  {banner.subtitle && <p style={{ marginBottom: 0 }}>{banner.subtitle}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      />

      {/* Block 2: best sellers, ranked by keys sold */}
      <Block<HomeProduct>
        title="Best sellers"
        path="/api/home/best-sellers"
        render={(products) => <ProductGrid products={products} />}
      />

      {/* Block 3: deals, ranked by discount */}
      <Block<HomeProduct>
        title="Deals"
        path="/api/home/deals"
        render={(products) => <ProductGrid products={products} />}
      />
    </div>
  );
}