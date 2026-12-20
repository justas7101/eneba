// Turns cents into a display price: 3599 -> "€35.99"
const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

export function formatPrice(cents: number): string {
  return euro.format(cents / 100);
}

// MySQL gives "2026-12-20 10:30:00" in UTC. Turn it into the viewer's local time.
export function formatDate(mysqlDate: string): string {
  return new Date(mysqlDate.replace(' ', 'T') + 'Z').toLocaleString();
}