export type JourneyType = "hajj" | "umrah";

export interface Faq {
  question: string;
  answer: string;
}

export interface PackageImage {
  src: string;
  alt: string;
  /** CSS object-position, also used as the zoom origin. */
  position: string;
  zoom: number;
}

export interface TravelPackage {
  slug: string;
  type: JourneyType;
  name: string;
  summary: string;
  /** null = not yet supplied by the business. Never invent values. */
  duration: string | null;
  departure: string | null;
  accommodation: string | null;
  transport: string | null;
  inclusions: string[];
  exclusions: string[];
  price: { amount: number; currency: string; note?: string } | null;
  paymentTerms: string | null;
  important: string[];
  faqs: Faq[];
  image: PackageImage;
  /** true = placeholder content that must be replaced before launch. */
  isDemo: boolean;
}

export interface Guide {
  slug: string;
  title: string;
  summary: string;
  icon: "hajj" | "umrah" | "ihram" | "documents" | "packing" | "reminders" | "dua";
  /** Religious content must be verified by a qualified scholar before publishing. */
  religious: boolean;
  sections: { heading: string; body: string[] }[];
  /** Official and reference links the guide was written from. */
  sources?: { label: string; url: string }[];
  /** Month the guide was last checked against its sources. */
  updated?: string;
}

export interface Testimonial {
  name: string;
  journey: string;
  quote: string;
  photo?: string;
  isDemo: boolean;
}

export interface EnquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  packageSlug: string;
  pilgrims: number;
  preferredDate: string;
  message: string;
}
