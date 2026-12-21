// Turns cents into a display price: 3599 -> "€35.99"
const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

export function formatPrice(cents: number): string {
  return euro.format(cents / 100);
}

// MySQL gives "2026-12-20 10:30:00" in UTC. Turn it into the viewer's local time.
export function formatDate(mysqlDate: string): string {
  return new Date(mysqlDate.replace(' ', 'T') + 'Z').toLocaleString();
}

// A colored gradient used in place of a cover image. The hue comes from the product
// id, so a game always keeps the same color.
export function coverGradient(productId: number): string {
  const hue = (productId * 67) % 360;
  return `linear-gradient(160deg, hsl(${hue} 55% 38%), hsl(${(hue + 50) % 360} 60% 18%))`;
}

// How much cheaper `price` is than the normal price, in whole percent (0 = no discount).
export function discountPercent(listPrice: number | null, price: number): number {
  if (!listPrice || listPrice <= price) return 0;
  return Math.round((100 * (listPrice - price)) / listPrice);
}