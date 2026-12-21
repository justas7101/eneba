// Shapes of the JSON our backend returns. Prices are in cents.

// One card in the catalog (GET /api/products)
export interface ProductSummary {
  id: number;
  name: string;
  image_url: string | null;
  release_year: number;
  price_cents: number;   // cheapest matching offer
  offer_count: number;
}

export interface ProductListResponse {
  items: ProductSummary[];
  total: number;
  page: number;
  per_page: number;
}

// Options for the filter dropdowns (GET /api/filters)
export interface FiltersResponse {
  platforms: { id: number; name: string }[];
  regions: { id: number; name: string }[];
}

// One suggestion in the header search dropdown (GET /api/search)
export interface SearchSuggestion {
  id: number;
  name: string;
  image_url: string | null;
  price_cents: number;
}

export interface SearchResponse {
  items: SearchSuggestion[];
}

// One seller's offer for a product (part of GET /api/products/{id})
export interface ProductOffer {
  id: number;
  price_cents: number;
  seller_name: string;
  seller_rating: string; // MySQL DECIMAL arrives as text, e.g. "4.7"
  platform: string;
  region: string;
  stock: number;         // unsold keys left
}

// A product with all its available offers (cheapest first)
export interface ProductDetail {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  release_year: number;
  list_price_cents: number | null;   // the game's normal price, for showing discounts
  offers: ProductOffer[];
}

// The signed-in user (GET /api/me)
export interface User {
  id: number;
  email: string;
}

// Answer of POST /api/login and POST /api/register
export interface AuthResponse {
  token: string;
  user: User;
}

// One cart line as stored in the browser: just which offer and how many.
export interface CartLine {
  offer_id: number;
  quantity: number;
}

// Live details of an offer in the cart (GET /api/offers?ids=...)
export interface CartOffer {
  id: number;
  product_id: number;
  product_name: string;
  seller_name: string;
  platform: string;
  region: string;
  price_cents: number;
  stock: number;
}

// One purchased key in an order (part of GET /api/orders/{id})
export interface OrderItem {
  key_value: string;
  price_cents: number;   // price paid for this key
  product_id: number;
  product_name: string;
  platform: string;
  region: string;
  seller_name: string;
}

export interface OrderDetail {
  id: number;
  total_cents: number;
  created_at: string;    // "2026-12-20 10:30:00" in UTC
  items: OrderItem[];
}

// One row in the order history (GET /api/orders)
export interface OrderSummary {
  id: number;
  total_cents: number;
  created_at: string;
  item_count: number;   // number of keys in the order
  products: string[];   // distinct game names
}

// A homepage banner (GET /api/home/banners)
export interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  link_url: string;          // a path inside the app, e.g. "/store"
}

// A product tile in a homepage block. Best sellers fill `sold`;
// deals fill `list_price_cents` and `discount_percent`.
export interface HomeProduct {
  id: number;
  name: string;
  image_url: string | null;
  price_cents: number;       // cheapest in-stock offer
  sold?: number;
  list_price_cents?: number;
  discount_percent?: number;
}