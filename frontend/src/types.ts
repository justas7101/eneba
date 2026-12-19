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