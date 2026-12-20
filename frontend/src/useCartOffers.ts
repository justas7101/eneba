import { useEffect, useState } from 'react';
import { apiGet } from './api';
import type { CartLine, CartOffer } from './types';

// Loads the current price and stock of the offers in the cart.
// `offers` stays null until the first answer arrives.
export function useCartOffers(lines: CartLine[]) {
  const [offers, setOffers] = useState<CartOffer[] | null>(null);
  const [error, setError] = useState('');

  // Which offers are in the cart, e.g. "1,4". Changing a quantity doesn't change
  // this text, so quantity changes don't trigger a reload.
  const ids = lines.map((line) => line.offer_id).sort((a, b) => a - b).join(',');

  useEffect(() => {
    if (!ids) {
      setOffers([]);
      return;
    }
    let cancelled = false;
    apiGet<{ items: CartOffer[] }>('/api/offers?ids=' + ids)
      .then((data) => {
        if (!cancelled) {
          setOffers(data.items);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your cart.');
      });
    return () => {
      cancelled = true;
    };
  }, [ids]);

  return { offers, error };
}