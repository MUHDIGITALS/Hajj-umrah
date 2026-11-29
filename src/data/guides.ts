import type { Guide } from "../types";

/**
 * Pilgrim's Guide. Written from the Saudi Ministry of Hajj and Umrah, the Nusuk platform and the
 * Saudi Ministry of Health, cross-checked against published Hajj reporting. Wording is our own.
 */
const UPDATED = "November 2026";

const S = {
  umrahGuide: { label: "Ministry of Hajj and Umrah: Umrah and Visit Guide (English, PDF)", url: "https://haj.gov.sa/-/media/Project/HAJJ/Awareness-Guides/UMRAH-VISIT-GUIDE/English/EN-Umrah-visit-Guide.pdf" },
  hajjUmrahGuide: { label: "Ministry of Hajj and Umrah: guide to Hajj and Umrah rites (PDF)", url: "https://media1.haj.gov.sa/storage/uploads/NCx5KY9Y9QDguXX5DJmSKiGcKgyoO07PZgZlNn4w.pdf" },
  ministry: { label: "Ministry of Hajj and Umrah: Umrah services and calendar", url: "https://www.haj.gov.sa/Umrah" },
  nusuk: { label: "Nusuk: official Umrah platform", url: "https://umrah.nusuk.sa" },
  visa: { label: "Saudi Ministry of Foreign Affairs: visa portal", url: "https://visa.mofa.gov.sa/" },
  learn: { label: "Ministry of Hajj and Umrah: awareness and learning platform", url: "https://learn.haj.gov.sa/home/tracks/5062" },
  mohUmrah: { label: "Ministry of Health: health requirements for Umrah (PDF)", url: "https://www.moh.gov.sa/en/HealthAwareness/Pilgrims-Health/Documents/Health-Regulations-Umrah-EN.pdf" },
  mohHajj: { label: "Ministry of Health: health requirements for Hajj (PDF)", url: "https://moh.gov.sa/HealthAwareness/Pilgrims-Health/Documents/Hajj-Health-Requirements-English-language.pdf" },
  mohVaccines: { label: "Ministry of Health: approved vaccines for pilgrims", url: "https://www.moh.gov.sa/en/HealthAwareness/Pilgrims-Health/Approved-Vaccines" },
  khaleej: { label: "Khaleej Times: Hajj explained, step by step", url: "https://www.khaleejtimes.com/world/gulf/first-time-hajj-guide-saudi-arabia-makkah" },
  arabnews: { label: "Arab News: the step-by-step guide to Hajj", url: "https://arabnews.com/Hajj2026" },
  islamonline: { label: "IslamOnline: Hajj step by step", url: "https://islamonline.net/English/hajj/Step_by_Step/index.shtml" },
};

export const guides: Guide[] = [
  {
    slug: "preparing-for-hajj",
    title: "Preparing for Hajj",
    summary: "Practical and spiritual preparation, starting well before departure.",
    icon: "hajj",
    religious: true,
    updated: UPDATED,
    sections: [
      {
        heading: "Start early",
        body: [
          "Hajj asks a great deal of the body and the mind. Begin planning months ahead: confirm your documents, speak to your doctor and arrange your registration. Hajj takes place on fixed days of Dhul Hijjah, the last month of the Islamic calendar, so there is no flexibility on timing once the season begins.",
          "The Saudi authorities run Hajj registration and permits through the official Nusuk platform. Your travel operator should guide you through it, but you should know that it exists and that applying early matters.",
        ],
      },
      {
        heading: "Health requirements",
        body: [
          "The Saudi Ministry of Health publishes health requirements for every Hajj season. For recent seasons, proof of the quadrivalent (ACWY) meningococcal vaccine has been mandatory, with the vaccine received at least 10 days before arriving in the Hajj areas. It is required from age one and the ministry has stated it stays valid for five years.",
          "The ministry also recommends seasonal influenza vaccination and advises anyone with a chronic condition to see their doctor before travelling and to carry medical documents and enough of their medication. Requirements are reissued each season, so check the current version before you book your vaccinations.",
        ],
      },
      {
        heading: "Prepare your body",
        body: [
          "Expect long days of walking and standing in heat, often in crowds. Daily walking in the weeks before you travel makes the rites far more comfortable. Practise in the same sandals you will wear.",
        ],
      },
      {
        heading: "Learn the rites",
        body: [
          "Study the rites with a qualified teacher before you travel. Our Hajj step by step guide sets out the sequence of the days, and the Ministry of Hajj and Umrah offers free learning tracks in several languages.",
        ],
      },
    ],
    sources: [S.mohHajj, S.mohVaccines, S.learn, S.khaleej],
  },
  {
    slug: "hajj-step-by-step",
    title: "Hajj Step by Step",
    summary: "The rites of Hajj in order, from ihram to the farewell Tawaf.",
    icon: "hajj",
    religious: true,
    updated: UPDATED,
    sections: [
      {
        heading: "When and how",
        body: [
          "The rites of Hajj take place from the 8th to the 12th or 13th of Dhul Hijjah. Because the Islamic calendar is lunar, these dates move about ten days earlier each year in the Gregorian calendar.",
          "There are three ways to perform Hajj. Tamattu combines Umrah and Hajj with a separate ihram for each, and is the most common. Qiran combines both in one ihram and requires a sacrifice. Ifrad is Hajj alone. Your group leader and scholar will tell you which applies to you.",
        ],
      },
      {
        heading: "Before the 8th: Ihram",
        body: [
          "Pilgrims enter ihram at the miqat and make the intention. Those performing Tamattu complete Umrah first, leave ihram, and enter a new ihram for Hajj on the 8th.",
        ],
      },
      {
        heading: "8th Dhul Hijjah: Mina",
        body: [
          "Pilgrims travel to the tent city of Mina and spend the day and night there in prayer and remembrance. The five prayers from Zuhr to Fajr are offered in Mina, with the four-rak'ah prayers shortened.",
        ],
      },
      {
        heading: "9th: Arafah and Muzdalifah",
        body: [
          "After sunrise pilgrims travel to Arafah. Standing at Arafah from midday until sunset is the central rite of Hajj, and a Hajj without it is not valid. The day is spent in supplication, repentance and prayer.",
          "After sunset pilgrims move to Muzdalifah, where Maghrib and Isha are prayed together. They rest overnight in the open and gather small pebbles for the stoning ritual.",
        ],
      },
      {
        heading: "10th: Day of Eid",
        body: [
          "After Fajr, pilgrims go to Mina and stone Jamrat al-Aqabah. The sacrifice follows, then men shave or trim their hair and women trim a little, which ends most ihram restrictions.",
          "Pilgrims then travel to Makkah for Tawaf al-Ifadah, a required rite of Hajj, and for Sa'i between Safa and Marwah if they have not already completed it.",
        ],
      },
      {
        heading: "11th to 13th: Days of Tashreeq",
        body: [
          "Pilgrims stay in Mina and stone all three Jamarat each afternoon, seven pebbles at each. Those who leave early depart after the stoning on the 12th, and others stay for the 13th.",
        ],
      },
      {
        heading: "Farewell Tawaf",
        body: [
          "Before leaving Makkah, pilgrims perform the farewell Tawaf. Hajj is then complete.",
        ],
      },
      {
        heading: "A note on rulings",
        body: [
          "Details such as the timing of the stoning or the exact method of the sacrifice vary between schools of thought and depend on your circumstances. Follow the guidance of your group's scholar.",
        ],
      },
    ],
    sources: [S.hajjUmrahGuide, S.khaleej, S.arabnews, S.islamonline, S.learn],
  },
  {
    slug: "preparing-for-umrah",
    title: "Preparing for Umrah",
    summary: "What first-time pilgrims should know before they travel.",
    icon: "umrah",
    religious: true,
    updated: UPDATED,
    sections: [
      {
        heading: "When to go",
        body: [
          "Umrah can be performed through most of the year. The Ministry of Hajj and Umrah publishes an annual Umrah calendar, and the period around Hajj has restrictions, so check the current dates before you choose a departure.",
        ],
      },
      {
        heading: "Visa and registration",
        body: [
          "Pilgrims from outside Saudi Arabia need an Umrah visa, issued through the Saudi visa system, and register through the official Nusuk platform. Saudi rules now allow women of any age to apply to travel independently or as part of a group. Our visa assistance service can guide you through the application.",
        ],
      },
      {
        heading: "Health requirements",
        body: [
          "The Ministry of Health requires proof of the meningococcal ACWY vaccine for all Umrah travellers aged one and over, received at least 10 days before arrival. It also recommends other vaccinations, including keeping routine immunisations up to date, and advises travellers with chronic conditions to bring medical documents and enough medication.",
        ],
      },
      {
        heading: "Madinah is optional",
        body: [
          "Visiting Madinah and Al-Masjid an-Nabawi is not part of Umrah itself, but most pilgrims include it in their trip.",
        ],
      },
      {
        heading: "Learn the rites",
        body: [
          "Umrah takes only a few hours when you know the order of the rites. Read our Umrah step by step guide, and practise the talbiyah and the duas you intend to make.",
        ],
      },
    ],
    sources: [S.umrahGuide, S.ministry, S.nusuk, S.visa, S.mohUmrah],
  },
  {
    slug: "umrah-step-by-step",
    title: "Umrah Step by Step",
    summary: "The five rites of Umrah in order, from ihram to halq.",
    icon: "umrah",
    religious: true,
    updated: UPDATED,
    sections: [
      {
        heading: "Overview",
        body: [
          "Umrah has four core rites after the intention: Tawaf around the Kaaba, two rak'ahs of prayer, Sa'i between Safa and Marwah, and shaving or trimming the hair. Together with ihram, they are described below in order.",
        ],
      },
      {
        heading: "1. Ihram and intention",
        body: [
          "Wash or perform wudu, then put on ihram: two plain unstitched white sheets for men, and modest everyday clothing for women. At the miqat, make the intention for Umrah and begin reciting the talbiyah. Miqat boundaries depend on your route, and your guide will tell you where and when to enter ihram.",
        ],
      },
      {
        heading: "2. Tawaf",
        body: [
          "Enter Masjid al-Haram and begin at the Black Stone. Circle the Kaaba seven times, keeping the Kaaba on your left, and end where you began. Men traditionally uncover the right shoulder during Tawaf. Touching or kissing the Black Stone is only if it can be done without harm, otherwise it is enough to point towards it. Make dua freely during the circuits.",
        ],
      },
      {
        heading: "3. Two rak'ahs and Zamzam",
        body: [
          "After Tawaf, pray two rak'ahs, ideally near Maqam Ibrahim, or anywhere in the mosque if it is crowded. Then drink Zamzam water.",
        ],
      },
      {
        heading: "4. Sa'i",
        body: [
          "Walk between the hills of Safa and Marwah seven times, starting at Safa and finishing at Marwah. Going from one to the other counts as one lap. The rite remembers Hajar's search for water for her son Ismail. Both hills are now inside Masjid al-Haram, and wudu is not required for Sa'i.",
        ],
      },
      {
        heading: "5. Halq or taqsir",
        body: [
          "Men shave the head or trim the hair, and women trim a little from the ends. This completes Umrah and ends the state of ihram.",
        ],
      },
      {
        heading: "Practical tips",
        body: [
          "Tawaf and Sa'i are usually quieter after Isha or in the early morning. Wear comfortable non-slip sandals and carry them in a small bag when you enter the mosque.",
        ],
      },
    ],
    sources: [S.umrahGuide, S.hajjUmrahGuide, S.nusuk, S.learn],
  },
  {
    slug: "ihram-guidelines",
    title: "Ihram guidelines",
    summary: "An overview of entering the state of ihram.",
    icon: "ihram",
    religious: true,
    updated: UPDATED,
    sections: [
      {
        heading: "What ihram is",
        body: [
          "Ihram is the sacred state a pilgrim enters at the miqat by making the intention for Umrah or Hajj. The clothing is part of it, but the state begins with the intention, not the garments.",
        ],
      },
      {
        heading: "Clothing",
        body: [
          "Men wear two plain unstitched white sheets, one around the waist and one over the shoulders, with open sandals. Women wear modest ordinary clothing and do not need to change into a special garment.",
        ],
      },
      {
        heading: "Before you enter ihram",
        body: [
          "Perform ghusl or wudu, trim nails and groom yourself, and apply perfume to the body only before the intention, as scholars permit. Use unscented products afterwards.",
        ],
      },
      {
        heading: "Restrictions while in ihram",
        body: [
          "While in ihram, pilgrims avoid cutting hair or nails, using perfume, marital relations, hunting, and arguing or quarrelling. Men also avoid stitched clothing and covering the head. Ask your guide about any situation you are unsure of, since some matters have rulings that depend on circumstances.",
        ],
      },
    ],
    sources: [S.umrahGuide, S.hajjUmrahGuide],
  },
  {
    slug: "essential-travel-documents",
    title: "Essential travel documents",
    summary: "What to prepare, check and keep safe.",
    icon: "documents",
    religious: false,
    updated: UPDATED,
    sections: [
      {
        heading: "Core documents",
        body: [
          "Carry your passport, your visa, your return ticket and your hotel or accommodation confirmation. Check how much validity your passport needs against the current rules on the Saudi visa portal, and renew early if you are close to the limit.",
        ],
      },
      {
        heading: "Health documents",
        body: [
          "Bring proof of your meningococcal ACWY vaccination, recorded with the vaccine name and the date. If you hold an International Certificate of Vaccination, ask your clinic to record it there. If you take regular medication or have a medical condition, carry your doctor's letter and a supply that covers the whole trip.",
        ],
      },
      {
        heading: "Your booking with us",
        body: [
          "Keep your written booking confirmation, payment receipts and the contact details of your group leader and our team where you can reach them without data or a signal.",
        ],
      },
      {
        heading: "Keep copies",
        body: [
          "Keep photocopies and digital photos of every document in separate places, so that losing a passport never means losing all your information.",
        ],
      },
    ],
    sources: [S.visa, S.mohUmrah, S.nusuk],
  },
  {
    slug: "packing-checklist",
    title: "Packing checklist",
    summary: "A simple list to help you pack with confidence.",
    icon: "packing",
    religious: false,
    updated: UPDATED,
    sections: [
      {
        heading: "Worship",
        body: [
          "Ihram sets (men usually pack two), a small prayer mat, a pocket Qur'an or dua booklet, and a prayer counter if you use one.",
        ],
      },
      {
        heading: "Clothing and footwear",
        body: [
          "Light, breathable clothing, modest throughout. Comfortable non-slip sandals, because you will remove and carry them often, plus a small bag to carry them in. Add a light layer, since mosques and hotels are cooled strongly.",
        ],
      },
      {
        heading: "Health and personal care",
        body: [
          "Unscented soap, shampoo and deodorant for use in ihram, sun protection, a small first aid kit, your regular medication in its original packaging, and a refillable water bottle.",
        ],
      },
      {
        heading: "Practical",
        body: [
          "A small day bag, a power bank and charging cables, a travel adaptor, a pen, and a neck pouch or money belt for documents.",
        ],
      },
    ],
  },
  {
    slug: "travel-reminders",
    title: "Important travel reminders",
    summary: "Small things that make the journey smoother.",
    icon: "reminders",
    religious: false,
    updated: UPDATED,
    sections: [
      {
        heading: "Stay well",
        body: [
          "Drink water regularly, rest in the shade, and pace yourself in the heat. Wash your hands often and follow the Ministry of Health's public health guidance for large gatherings.",
        ],
      },
      {
        heading: "Choose your times",
        body: [
          "Crowds at the Haram are lighter after Isha and in the early morning. Plan your Tawaf and Sa'i for these times where you can.",
        ],
      },
      {
        heading: "Stay together",
        body: [
          "Agree a meeting point with your group, keep your hotel card and your group leader's number on you, and charge your phone before you set out.",
        ],
      },
      {
        heading: "Follow the guidance on the ground",
        body: [
          "Follow the instructions of the officials and signs in the Two Holy Mosques, and observe the etiquette described in the Ministry's Umrah and Visit Guide.",
        ],
      },
    ],
    sources: [S.umrahGuide, S.mohUmrah],
  },
  {
    slug: "duas-and-spiritual-preparation",
    title: "Duas and spiritual preparation",
    summary: "Preparing the heart as well as the itinerary.",
    icon: "dua",
    religious: true,
    updated: UPDATED,
    sections: [
      {
        heading: "Renew your intention",
        body: [
          "Make your journey sincerely for Allah. Repent for past wrongs, settle debts where you can, ask forgiveness of people you have wronged, and set your affairs in order before you leave.",
        ],
      },
      {
        heading: "Learn the talbiyah",
        body: [
          "The talbiyah is recited from the moment you enter ihram. Learn its Arabic wording and meaning well before you travel, ideally with a teacher.",
        ],
      },
      {
        heading: "Duas for the journey",
        body: [
          "Learn the duas you intend to make from a trusted teacher or a reliable printed source, and carry a small copy with you. The Ministry's learning platform includes guidance on supplications for each rite.",
        ],
      },
      {
        heading: "Prepare your heart",
        body: [
          "Increase your prayer, Qur'an recitation and charity in the weeks before you travel. Patience and good character with fellow pilgrims are part of the worship.",
        ],
      },
    ],
    sources: [S.learn, S.umrahGuide],
  },
];

export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
