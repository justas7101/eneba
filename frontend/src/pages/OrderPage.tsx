import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError, apiGet } from '../api';
import { formatDate, formatPrice } from '../format';
import type { OrderDetail } from '../types';

type Status = 'loading' | 'ready' | 'notfound' | 'error';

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

  if (status === 'loading') return <p>Loading...</p>;
  if (status === 'notfound') {
    return (
      <div>
        <h1>Order not found</h1>
        <Link to="/store">Back to the store</Link>
      </div>
    );
  }
  if (status === 'error' || !order) return <p>Could not load this order.</p>;

  return (
    <div>
      {justPaid && <p><strong>Thank you! Your payment was successful.</strong></p>}

      <h1>Order #{order.id}</h1>
      <p>Placed on {formatDate(order.created_at)}</p>

      {order.items.map((item) => (
        <div key={item.key_value} style={{ border: '1px solid #ccc', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <strong><Link to={`/product/${item.product_id}`}>{item.product_name}</Link></strong>
          <br />
          <small>{item.platform} · {item.region} · sold by {item.seller_name}</small>
          <p style={{ margin: '8px 0 0' }}>
            Your key: <code style={{ fontSize: '1.1em' }}>{item.key_value}</code>
            {' '}({formatPrice(item.price_cents)})
          </p>
        </div>
      ))}

      <h2>Total paid: {formatPrice(order.total_cents)}</h2>
    </div>
  );
}