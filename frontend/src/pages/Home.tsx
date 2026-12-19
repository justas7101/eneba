import { useEffect, useState } from 'react';
import { apiGet } from '../api';
import type { ProductListResponse } from '../types';

// Temporary page: proves the frontend can reach the backend and database.
export default function Home() {
  const [status, setStatus] = useState('checking...');
  const [total, setTotal] = useState<number | null>(null);

  // useEffect with [] runs once, when the page first appears.
  useEffect(() => {
    apiGet<{ status: string }>('/api/health')
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('unreachable'));

    apiGet<ProductListResponse>('/api/products')
      .then((data) => setTotal(data.total))
      .catch(() => setTotal(null));
  }, []);

  return (
    <div>
      <h1>Homepage 01</h1>
      <p>Backend status: {status}</p>
      <p>Products in catalog: {total ?? '...'}</p>
    </div>
  );
}