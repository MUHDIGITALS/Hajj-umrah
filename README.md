# HajjWay Travel Services — website

React 18 + TypeScript + Vite. No new dependencies were added (routing is a small built-in History-API router in `src/router.tsx`).

## Run and deploy
```bash
npm install
npm run dev        # development
npm run build      # type-check + production build -> dist/
```
`vercel.json` and `public/_redirects` provide the single-page-app fallback for Vercel / Netlify / Cloudflare Pages.
Before launch, replace `https://www.example.com` in `public/sitemap.xml` and `public/robots.txt` with the real domain.
Optional: set `VITE_ENQUIRY_ENDPOINT` to a server route that receives enquiries (POST JSON, see `src/services/enquiry.ts`).

## Structure
`src/components/{layout,home,packages,booking,ui}` · `src/pages` · `src/data` (packages, guides, FAQs, testimonials, site contact info) · `src/services` · `src/styles` · `src/types`

## Implemented
Responsive sticky header (dropdown + accessible mobile menu), full homepage (hero, trust strip, packages, about, journey timeline, Makkah/Madinah, guide, testimonials, CTA, footer), working package search with validation, Hajj/Umrah listings, package details with enquiry form, 7 guide articles, gallery, contact, FAQ, login/register foundations, "My Sacred Journey" portal layout, privacy/terms foundations, 404, SEO (titles, descriptions, Open Graph, canonical, sitemap, robots, JSON-LD), reduced-motion support, lazy-loaded routes.

## Needs a backend (not faked)
Authentication and sessions; storing enquiries; bookings, payments (Paystack/Flutterwave verification must be server-side with verified webhooks); private document storage with access control; admin system (packages, registrations, payments, document review, CMS, reports, staff roles). Keep it separate from the public site (e.g. a separate `/admin` app behind auth). Apply server-side validation, rate limiting, parameterised queries, RLS (if Supabase) and NDPA obligations (privacy notice, retention, access controls). Never put service keys in frontend code. Security has not been independently tested.

## Information needed from the client
Real packages (names, duration, dates, hotels, flights, inclusions/exclusions, prices, payment terms) · phone, email, WhatsApp, address, social links · company profile (history, licences, partners) · genuine testimonials with consent · licensed Makkah/Madinah photography (only `public/hero.jpg` exists; other imagery is crops or an illustration) · scholar-reviewed religious content (guides marked draft; no duas published) · privacy policy and terms · production domain.
