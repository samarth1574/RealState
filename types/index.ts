export interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  type: string;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  images: string[];
  is_featured: boolean;
  is_sold: boolean;
  created_at: string;
}

export interface AppUser {
  clerk_id: string;
  is_admin: boolean;
}

export interface SavedPropertyRow {
  id: string;
  property_id: string;
  properties: Property;
}

/** Serialisable filter set — doubles as part of the search query key. */
export interface PropertyFilters {
  search: string;
  type: string | null;
  bedrooms: number | null;
  minPrice: number | null;
  maxPrice: number | null;
}
