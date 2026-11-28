/**
 * Business information approved by Wetravels management (client questionnaire).
 * Values left undefined are never rendered. Do not add unconfirmed numbers:
 * the flyer lists extra phone numbers that management has not approved.
 */
export const site = {
  legalName: "Wetravels Nusuk Services Limited",
  name: "Wetravels Nusuk Services",
  shortName: "Wetravels",
  tagline: "Making Sacred Journeys Easier",
  established: 2026,
  url: "https://www.wetravelsnusukservices.com.ng",
  registration: "CAC registration in progress",
  contact: {
    phone: "+2348032066837" as string | undefined,
    whatsapp: "2348032066837" as string | undefined, // international digits only
    email: "info@wetravelsnusukservices.com.ng" as string | undefined,
    address: "180, Bamgbose Street, Lagos Island, Lagos State, Nigeria" as string | undefined,
    hours: undefined as string | undefined, // supplied by management later
  },
  social: {
    facebook: undefined as string | undefined,
    instagram: undefined as string | undefined,
    tiktok: undefined as string | undefined,
    youtube: undefined as string | undefined,
    x: undefined as string | undefined,
  },
};

export const hasContactDetails = Object.values(site.contact).some(Boolean);
