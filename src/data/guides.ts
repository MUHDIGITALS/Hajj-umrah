import type { Guide } from "../types";

/**
 * Guide content is a drafting foundation. Anything marked religious: true must
 * be reviewed by a qualified scholar before it is published as guidance.
 */
export const guides: Guide[] = [
  {
    slug: "preparing-for-hajj",
    title: "Preparing for Hajj",
    summary: "Practical and spiritual preparation, starting well before departure.",
    icon: "hajj",
    religious: true,
    sections: [
      {
        heading: "Start early",
        body: [
          "Hajj asks a great deal of the body and the mind. Begin planning months ahead: confirm your documents, speak to your doctor about your health and gather the arrangements you will need.",
        ],
      },
      {
        heading: "Prepare your body",
        body: [
          "Expect long periods of walking and standing in hot conditions. Gradual daily walking beforehand makes the journey more comfortable. Ask your doctor about any medication or vaccination advice that applies to you.",
        ],
      },
      {
        heading: "Learn the rites",
        body: [
          "Study the rites with a qualified teacher before you travel. The detailed rulings for each rite will be added here after scholarly review.",
        ],
      },
    ],
  },
  {
    slug: "preparing-for-umrah",
    title: "Preparing for Umrah",
    summary: "What first-time pilgrims should know before they travel.",
    icon: "umrah",
    religious: true,
    sections: [
      {
        heading: "Plan your time",
        body: ["Decide how long you wish to stay in Makkah and Madinah, then check that your documents and dates align."],
      },
      {
        heading: "Learn the steps",
        body: [
          "Umrah has a set order of rites. Learn them with a qualified teacher before departure. A verified step-by-step explanation will be added here after scholarly review.",
        ],
      },
      {
        heading: "Travel comfortably",
        body: ["Bring comfortable footwear, stay hydrated and allow time to rest between acts of worship."],
      },
    ],
  },
  {
    slug: "ihram-guidelines",
    title: "Ihram guidelines",
    summary: "An overview of entering the state of ihram.",
    icon: "ihram",
    religious: true,
    sections: [
      {
        heading: "What ihram is",
        body: [
          "Ihram is the sacred state a pilgrim enters before performing Hajj or Umrah, together with the intention and the clothing associated with it.",
        ],
      },
      {
        heading: "Before you travel",
        body: [
          "Ask your group leader or a qualified scholar where and when you will enter ihram on your itinerary. Detailed rulings will be added after scholarly review.",
        ],
      },
    ],
  },
  {
    slug: "essential-travel-documents",
    title: "Essential travel documents",
    summary: "What to prepare, check and keep safe.",
    icon: "documents",
    religious: false,
    sections: [
      {
        heading: "Check official requirements",
        body: [
          "Entry rules change and depend on your nationality. Confirm current requirements with the official authorities and your embassy or consulate before you rely on any list.",
        ],
      },
      {
        heading: "Typical items to prepare",
        body: [
          "A valid passport, passport photographs, any visa or permit your journey requires, vaccination records if requested, and your travel confirmation.",
        ],
      },
      {
        heading: "Keep copies safe",
        body: [
          "Keep digital and paper copies separately from the originals. Never share identity documents through an unsecured form or messaging link; ask our team how to share them securely.",
        ],
      },
    ],
  },
  {
    slug: "packing-checklist",
    title: "Packing checklist",
    summary: "A simple list to help you pack with confidence.",
    icon: "packing",
    religious: false,
    sections: [
      {
        heading: "Clothing and comfort",
        body: ["Light, modest and comfortable clothing, well-worn walking footwear, and a small bag for daily use."],
      },
      {
        heading: "Health and personal care",
        body: [
          "Prescription medicines in their original packaging, with a doctor's note if needed, plus basic first-aid items, sun protection and unscented toiletries.",
        ],
      },
      {
        heading: "Useful extras",
        body: ["A refillable water bottle, a phone charger and power bank, and a notebook for duas and contact numbers."],
      },
    ],
  },
  {
    slug: "travel-reminders",
    title: "Important travel reminders",
    summary: "Small things that make the journey smoother.",
    icon: "reminders",
    religious: false,
    sections: [
      {
        heading: "Before departure",
        body: [
          "Re-check your confirmation details, tell family where you will be staying, and keep your group leader's contact details on paper and on your phone.",
        ],
      },
      {
        heading: "During the journey",
        body: [
          "Drink water regularly, rest when you need to and keep valuables close. Follow the guidance of your group leader and local authorities.",
        ],
      },
    ],
  },
  {
    slug: "duas-and-spiritual-preparation",
    title: "Duas and spiritual preparation",
    summary: "Preparing the heart as well as the itinerary.",
    icon: "dua",
    religious: true,
    sections: [
      {
        heading: "Prepare the heart",
        body: [
          "Make sincere intention, seek forgiveness, settle outstanding obligations where you can, and ask for the prayers of family and friends.",
        ],
      },
      {
        heading: "Duas",
        body: [
          "Verified Arabic text, transliteration and translation will be added here once reviewed by a qualified scholar. We do not publish duas from memory.",
        ],
      },
    ],
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
