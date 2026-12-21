import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiGet } from '../api';
import ProductCard from '../components/ProductCard';
import type { FiltersResponse, ProductListResponse } from '../types';

const PER_PAGE = 4; // small on purpose, so pagination is visible with few products

export default function Store() {
  // The URL query string is our single source of truth for filters.
  const [params, setParams] = useSearchParams();

  const [filters, setFilters] = useState<FiltersResponse | null>(null);
  const [result, setResult] = useState<ProductListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // What the person is typing. It only goes into the URL when they submit.
  const [searchText, setSearchText] = useState(params.get('search') ?? '');
  const [minText, setMinText] = useState(params.get('min') ?? '');
  const [maxText, setMaxText] = useState(params.get('max') ?? '');

  // When the URL's search changes from outside this page (e.g. the header search
  // box), keep the Store's own search input in sync with it.
  const urlSearch = params.get('search') ?? '';
  useEffect(() => {
    setSearchText(urlSearch);
  }, [urlSearch]);

  // Load the dropdown options once.
  useEffect(() => {
    apiGet<FiltersResponse>('/api/filters').then(setFilters).catch(() => {});
  }, []);

  // Reload the products every time the URL's query string changes.
  const queryString = params.toString();
  useEffect(() => {
    // Build the backend query from the URL. The backend wants prices in cents,
    // the URL has euros (nicer to read), so we convert here.
    const api = new URLSearchParams({ per_page: String(PER_PAGE) });
    for (const key of ['search', 'platform', 'region', 'sort', 'page']) {
      const value = params.get(key);
      if (value) api.set(key, value);
    }
    for (const [urlKey, apiKey] of [['min', 'min_price'], ['max', 'max_price']]) {
      const euros = Number(params.get(urlKey));
      if (params.get(urlKey) && !Number.isNaN(euros)) {
        api.set(apiKey, String(Math.round(euros * 100)));
      }
    }

    // If the filters change before this request finishes, ignore the old answer.
    let cancelled = false;
    setLoading(true);
    apiGet<ProductListResponse>('/api/products?' + api.toString())
      .then((data) => {
        if (!cancelled) {
          setResult(data);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load products.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true; // runs when queryString changes again
    };
  }, [queryString]);

  // Change one URL parameter (empty value removes it). Any filter change goes back to page 1.
  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  }

  // Apply the text boxes (search + price range) when the form is submitted.
  function applyForm(event: FormEvent) {
    event.preventDefault(); // stop the browser from reloading the page
    const next = new URLSearchParams(params);
    for (const [key, value] of [['search', searchText.trim()], ['min', minText], ['max', maxText]]) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    setParams(next);
  }

  function reset() {
    setSearchText('');
    setMinText('');
    setMaxText('');
    setParams({});
  }

  const page = Number(params.get('page') ?? 1);
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.per_page)) : 1;

  return (
    <div>
      <h1>All games</h1>

      <div className="store">
        {/* ---- Filter sidebar ---- */}
        <form className="filters" onSubmit={applyForm}>
          <label className="filter-box">
            <span className="filter-title">Search</span>
            <input
              placeholder="Name of a game"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </label>

          <label className="filter-box">
            <span className="filter-title">Platform</span>
            <select value={params.get('platform') ?? ''} onChange={(e) => setParam('platform', e.target.value)}>
              <option value="">All platforms</option>
              {filters?.platforms.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>

          <label className="filter-box">
            <span className="filter-title">Region</span>
            <select value={params.get('region') ?? ''} onChange={(e) => setParam('region', e.target.value)}>
              <option value="">All regions</option>
              {filters?.regions.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </label>

          <div className="filter-box">
            <span className="filter-title">Price range (EUR)</span>
            <div className="price-row">
              <input type="number" min="0" placeholder="Min" aria-label="Minimum price in euros"
                value={minText} onChange={(e) => setMinText(e.target.value)} />
              <input type="number" min="0" placeholder="Max" aria-label="Maximum price in euros"
                value={maxText} onChange={(e) => setMaxText(e.target.value)} />
            </div>
          </div>

          <div className="filter-box filter-actions">
            <button type="submit">Apply</button>
            <button type="button" onClick={reset}>Reset</button>
          </div>
        </form>

        {/* ---- Results ---- */}
        <section>
          <div className="results-bar">
            <span>
              {result && `Results found: ${result.total}`}
              {loading && result && ' (updating...)'}
            </span>

            <select aria-label="Sort" value={params.get('sort') ?? ''} onChange={(e) => setParam('sort', e.target.value)}>
              <option value="">Sort: A to Z</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          {error && <p>{error}</p>}
          {loading && !result && <p className="muted">Loading...</p>}

          {result && (
            <>
              {result.items.length === 0 ? (
                <p>No products found. Try changing the filters.</p>
              ) : (
                <div className="product-grid">
                  {result.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}

              {/* ---- Pagination ---- */}
              <div className="pagination">
                <button disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button disabled={page >= totalPages} onClick={() => setParam('page', String(page + 1))}>Next</button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}