import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api';
import ProductCard from '../components/ProductCard';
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
    <section className="block">
      {title && <h2>{title}</h2>}
      {failed && <p>Could not load this section.</p>}
      {!failed && !items && <p className="muted">Loading...</p>}
      {items && render(items)}
    </section>
  );
}

// Best sellers and deals both show products as a grid of cards.
function ProductGrid({ products }: { products: HomeProduct[] }) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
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
          <div className="banners">
            {banners.map((banner) => (
              <Link key={banner.id} to={banner.link_url} className="banner">
                <h2>{banner.title}</h2>
                {banner.subtitle && <p>{banner.subtitle}</p>}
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