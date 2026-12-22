export type PropertyType =
  | "apartment"
  | "house"
  | "villa"
  | "studio"
  | "penthouse"
  | "townhouse";
export type PropertyStatus = "for-sale" | "for-rent" | "sold" | "rented";

export type ApprovalStatus = "approved" | "pending" | "rejected";

export interface Property {
  id: string;
  title: string;
  description: string;
  type: PropertyType;
  status: PropertyStatus;
  price: number;
  priceUnit: "month" | "total";
  bedrooms: number;
  bathrooms: number;
  area: number;
  yearBuilt: number;
  images: string[];
  address: string;
  city: string;
  neighborhood: string;
  coordinates: { lat: number; lng: number };
  amenities: string[];
  agentId: string;
  ownerId?: string;
  approvalStatus?: ApprovalStatus;
  rejectionReason?: string;
  verified?: boolean;
  featured: boolean;
  createdAt: string;
  views: number;
  reraId?: string;
  approval?: string;
  furnishing?: "Fully Furnished" | "Semi-Furnished" | "Unfurnished";
  parking?: string;
  facing?: "East" | "North" | "North-East" | "West" | "South";
  securityDeposit?: number;
  maintenance?: number;
  priceHistory?: Array<{ month: string; price: number }>;
}

export interface PropertyFilters {
  query: string;
  city: string;
  type: PropertyType | "";
  status: PropertyStatus | "";
  minPrice: number;
  maxPrice: number;
  minBeds: number;
  minBaths: number;
  amenities: string[];
  sortBy: "price-asc" | "price-desc" | "newest" | "popular";
}
