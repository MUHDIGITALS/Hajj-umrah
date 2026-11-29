export type Category = "standard" | "premium" | "vvip" | "visa_assistance" | "hajj";

export interface Departure {
  id: string;
  season: "december" | "january" | "ramadan" | "other";
  depart_date: string;
  return_date: string;
  duration_nights: number | null;
  flight_info: string | null;
  airline: string | null;
  seats_left: number | null;
  price_adult: number | null;
  price_child: number | null;
  price_infant: number | null;
}

export interface Accommodation {
  id: string;
  city: string;
  hotel_name: string | null;
  room_occupancy: string | null;
  nights: number | null;
  distance_note: string | null;
}

export interface DbPackage {
  id: string;
  slug: string;
  name: string;
  category: Category;
  summary: string | null;
  image_path: string | null;
  image_alt: string | null;
  currency: string;
  price_approved: boolean;
  price_adult: number | null;
  price_child: number | null;
  price_infant: number | null;
  visa_fee: number | null;
  optional_charges: { label: string; amount: number }[];
  discount_note: string | null;
  departures: Departure[];
  // detail only
  description?: string | null;
  transfers?: string | null;
  inclusions?: string[];
  exclusions?: string[];
  booking_conditions?: string | null;
  flight_info?: string | null;
  accommodations?: Accommodation[];
}

export interface DbFaq {
  id: string;
  section: string;
  question: string;
  answer: string;
  sort_order: number;
}

export interface BookingResult {
  reference: string;
  quoted_total: number | null;
  status: string;
  duplicate: boolean;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  standard: "Standard",
  premium: "Premium",
  vvip: "VVIP",
  visa_assistance: "Visa Assistance",
  hajj: "Hajj",
};
export const SEASON_LABEL: Record<string, string> = {
  december: "December",
  january: "January",
  ramadan: "Ramadan",
  other: "Other dates",
};
