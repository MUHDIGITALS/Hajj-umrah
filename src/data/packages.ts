import type { TravelPackage } from "../types";

/**
 * DEMONSTRATION DATA. These are not real products. Prices, dates, hotels and
 * flights are intentionally null until HajjWay supplies approved details.
 * Replace this file (or load it from an API) when real packages exist.
 */
const common = {
  duration: null,
  departure: null,
  accommodation: null,
  transport: null,
  price: null,
  paymentTerms: null,
  isDemo: true,
} as const;

const exclusionsDemo = [
  "Personal expenses and shopping",
  "Optional extras not listed in the final itinerary",
];

const importantDemo = [
  "This is demonstration content. The final inclusions, dates and conditions will be confirmed in writing by HajjWay.",
  "Submitting an enquiry is not a reservation. Nothing is confirmed until you receive written confirmation.",
];

export const packages: TravelPackage[] = [
  {
    ...common,
    slug: "hajj-demo-standard",
    type: "hajj",
    name: "Hajj Programme — Standard",
    summary: "A structured Hajj itinerary with guided support. Final details to be confirmed by HajjWay.",
    inclusions: [
      "Accommodation in Makkah and Madinah",
      "Ground transport between cities",
      "Guidance and assistance during the journey",
    ],
    exclusions: exclusionsDemo,
    important: importantDemo,
    faqs: [
      {
        question: "When will dates and prices be available?",
        answer: "Send an enquiry and our team will share confirmed details as soon as they are approved.",
      },
    ],
    image: { src: "/hero.jpg", alt: "The Kaaba in Masjid al-Haram at sunset", position: "46% 72%", zoom: 1.5 },
  },
  {
    ...common,
    slug: "hajj-demo-comfort",
    type: "hajj",
    name: "Hajj Programme — Comfort",
    summary: "A Hajj itinerary with a focus on closer accommodation and smaller groups. Details to be confirmed.",
    inclusions: [
      "Accommodation in Makkah and Madinah",
      "Ground transport between cities",
      "Dedicated pilgrim support before and during travel",
    ],
    exclusions: exclusionsDemo,
    important: importantDemo,
    faqs: [],
    image: { src: "/hero.jpg", alt: "Makkah Royal Clock Tower above Masjid al-Haram", position: "62% 18%", zoom: 1.7 },
  },
  {
    ...common,
    slug: "umrah-demo-essentials",
    type: "umrah",
    name: "Umrah Programme — Essentials",
    summary: "A simple Umrah itinerary for first-time and returning pilgrims. Details to be confirmed.",
    inclusions: [
      "Accommodation in Makkah and Madinah",
      "Airport and ground transfers",
      "Pre-departure guidance",
    ],
    exclusions: exclusionsDemo,
    important: importantDemo,
    faqs: [],
    image: { src: "/hero.jpg", alt: "Minarets of Masjid al-Haram at dusk", position: "8% 45%", zoom: 1.7 },
  },
  {
    ...common,
    slug: "umrah-demo-extended",
    type: "umrah",
    name: "Umrah Programme — Extended Stay",
    summary: "An Umrah itinerary with additional time in both cities. Details to be confirmed.",
    inclusions: [
      "Accommodation in Makkah and Madinah",
      "Airport and ground transfers",
      "Assistance throughout the stay",
    ],
    exclusions: exclusionsDemo,
    important: importantDemo,
    faqs: [],
    image: { src: "/hero.jpg", alt: "Pilgrims gathered in the courtyard of Masjid al-Haram", position: "50% 96%", zoom: 1.6 },
  },
];

export const getPackage = (slug: string) => packages.find((p) => p.slug === slug);
export const packagesByType = (type: TravelPackage["type"]) => packages.filter((p) => p.type === type);
