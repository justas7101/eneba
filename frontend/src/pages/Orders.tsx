import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api';
import { formatDate, formatPrice } from '../format';
import type { OrderSummary } from '../types';

export default function Orders() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null); // null = loading
  const [error, setError] = useState('');

  // Load the order history once, when the page opens.
  useEffect(() => {
    let cancelled = false;
    apiGet<{ items: OrderSummary[] }>('/api/orders')
      .then((data) => {
        if (!cancelled) setOrders(data.items);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your orders.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p>{error}</p>;
  if (!orders) return <p>Loading...</p>;

  if (orders.length === 0) {
    return (
      <div>
        <h1>My orders</h1>
        <p>You haven't bought anything yet.</p>
        <Link to="/store">Browse the store</Link>
      </div>
    );
  }

  return (
    <div>
      <h1>My orders</h1>

      {orders.map((order) => (
        <Link
          key={order.id}
          to={`/orders/${order.id}`}
          style={{ display: 'block', textDecoration: 'none', color: 'inherit', marginBottom: 12 }}
        >
          <div style={{ border: '1px solid #ccc', borderRadius: 8, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>Order #{order.id}</strong>
              <strong>{formatPrice(order.total_cents)}</strong>
            </div>
            <small>{formatDate(order.created_at)} · {order.item_count} key(s)</small>
            <p style={{ margin: '8px 0 0' }}>{order.products.join(', ')}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}