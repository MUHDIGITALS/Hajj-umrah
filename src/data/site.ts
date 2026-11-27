/**
 * Business information. Every value is optional: fill in only what the client
 * has approved. Empty values are never rendered, so nothing is invented.
 */
export const site = {
  name: "HajjWay Travel Services",
  shortName: "HajjWay",
  contact: {
    phone: undefined as string | undefined,
    email: undefined as string | undefined,
    whatsapp: undefined as string | undefined, // international digits only, e.g. "234..."
    address: undefined as string | undefined,
  },
  social: {
    facebook: undefined as string | undefined,
    instagram: undefined as string | undefined,
    youtube: undefined as string | undefined,
    x: undefined as string | undefined,
  },
};

export const hasContactDetails = Object.values(site.contact).some(Boolean);
