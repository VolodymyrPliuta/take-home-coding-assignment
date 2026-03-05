export const LOCATIONS = {
  "New York": "America/New_York",
  "Los Angeles": "America/Los_Angeles",
  London: "Europe/London"
} as const;

export type LocationName = keyof typeof LOCATIONS;
export type TimeZone = (typeof LOCATIONS)[LocationName];

export const CATEGORIES = ["Camera", "Lens", "Lighting", "Audio", "Accessories"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface CatalogItem {
  id: string;
  name: string;
  category: Category;
  dailyRate: number;
}

export interface RentalItemSelection {
  itemId: string;
  insuranceSelected: boolean;
}

export interface CalculateRentalRequest {
  location: LocationName;
  startDate: string;
  returnDate: string;
  items: RentalItemSelection[];
}

export interface ItemBreakdown {
  itemId: string;
  name: string;
  category: Category;
  dailyRateAtCalculation: number;
  baseCost: number;
  insuranceCost: number;
  lineTotal: number;
}

export interface RentalSnapshot {
  rentalId: string;
  location: LocationName;
  timeZone: TimeZone;
  startDate: string;
  returnDate: string;
  rentalDays: number;
  itemsBreakdown: ItemBreakdown[];
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  postDiscountSubtotal: number;
  insuranceTotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  createdAt: string;
}

export interface ApiError {
  error: string;
  details?: string[];
}
