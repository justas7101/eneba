import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError, apiGet } from '../api';
import { formatDate, formatPrice } from '../format';
import type { OrderDetail } from '../types';

type Status = 'loading' | 'ready' | 'notfound' | 'error';

// Copies a key to the clipboard and briefly says "Copied!".
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked by the browser: the key is still visible to copy by hand
    }
  }

  return <button onClick={copy}>{copied ? 'Copied!' : 'Copy'}</button>;
}

export default function OrderPage() {
  const { id } = useParams();
  const location = useLocation();
  // Checkout sends us here with { justPaid: true } so we can show a thank-you message.
  const justPaid = (location.state as { justPaid?: boolean } | null)?.justPaid === true;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    apiGet<OrderDetail>(`/api/orders/${id}`)
      .then((data) => {
        if (cancelled) return;
        setOrder(data);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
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
        <h1>Order not found</h1>
        <Link to="/store">Back to the store</Link>
      </div>
    );
  }
  if (status === 'error' || !order) return <p className="error">Could not load this order.</p>;

  return (
    <div>
      {justPaid && <p className="notice">Thank you! Your payment was successful.</p>}

      <h1>Order #{order.id}</h1>
      <p className="muted">Placed on {formatDate(order.created_at)}</p>

      {order.items.map((item) => (
        <div key={item.key_value} className="key-card">
          <strong><Link to={`/product/${item.product_id}`}>{item.product_name}</Link></strong>
          <div className="muted">{item.platform} · {item.region} · sold by {item.seller_name}</div>

          <div className="key-row">
            <code className="key-value">{item.key_value}</code>
            <CopyButton text={item.key_value} />
            <span className="muted">{formatPrice(item.price_cents)}</span>
          </div>
        </div>
      ))}

      <h2>Total paid: {formatPrice(order.total_cents)}</h2>
    </div>
  );
}