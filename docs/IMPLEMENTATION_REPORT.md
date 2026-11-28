# Wetravels admin platform: implementation report

## IMPORTANT: run the database migrations first
The migrations in `supabase/migrations/` were **written but not applied** (the apply step was not approved in the build session, and no local Postgres was available to test-run them). Until you run them, the new screens that depend on new tables or functions (pilgrim fields, visas, refunds, follow-ups, communications, dashboard analytics, CMS drafts, settings) will show errors, while the existing public site keeps working.

1. Back up first: Supabase → Database → Backups (or `pg_dump`).
2. Supabase → SQL Editor: run `002_admin_schema.sql`, then `003_admin_functions.sql`. Both are idempotent and non-destructive (no table dropped, no row deleted). The base schema (001) is already live in your project.
3. Check **Advisors → Security** afterwards.
4. Sign in as a super administrator and click through each menu item.

## Completed (all backed by real database data)
- **Shell:** navy sidebar with logo, 6 collapsible groups, gold active state, mobile drawer, breadcrumbs, global search (bookings/pilgrims/enquiries), quick actions, notification bell with unread count, user menu, permission-aware menu **and** database-enforced access.
- **Dashboard:** 10 KPI cards with drill-downs, date filters (today/7/30/90/this year/custom), booking trend, status donut, revenue, package popularity, enquiry conversion, monthly activity, recent bookings/enquiries/payments, upcoming departures, outstanding actions, latest staff activity, alerts, quick actions. Percent changes are shown only when a previous period exists; otherwise "n/a".
- **Bookings:** server-side search + filters (status, package, payment status, departure dates) + pagination, CSV export, staff-created bookings (`staff_create_booking`, uses approved prices only), detail with travellers, payments, documents, communication log, internal notes, status history, assignment, status change (cancel needs a reason), print/confirmation document.
- **Pilgrims:** register, search, group by departure/travel group, link to booking, emergency contact, assistance needs, document status. **Passport data lives in a separate table with no direct access**; only `get_passport`/`set_passport` (permission `pilgrims.sensitive`, access logged, values never written to the audit log, never exported).
- **Umrah packages:** list with filters, create/edit, publish/unpublish/archive/restore, prices (adult/child/infant/visa, approval flag), inclusions/exclusions, transfers, flight info, visa arrangements, booking conditions, image upload, departures (Dec/Jan/Ramadan/other, return date, nights, capacity, airline, overrides, publish) and hotel/occupancy editing.
- **Hajj enquiries:** interest-only workflow with the 7 requested statuses, assignment, follow-up date, notes, communication log, search/filter/CSV. No Hajj payment or booking flow exists.
- **Customer enquiries (CRM):** all enquiry types, priority, status, assignment, follow-up dates, tasks, notes, communication history, archive, convert to booking, customer profile (bookings and enquiries only).
- **Visa applications:** reference, applicant, booking, required-document checklist (received/verified), 9 statuses, responsible staff, notes, communication log. No approval is implied or promised.
- **Payments & refunds:** record bank transfers, pending vs verified, second-person verification, outstanding balances, refund requests with approve/reject/record workflow, refund cap against verified payments, audit trail. Online gateway is disabled; no transaction is simulated and no money moves.
- **Travel documents:** private bucket, 10 MB limit, PDF/JPG/PNG/WebP only, signed 60-second links, passport scans restricted to passport-access roles, verify/reject, replace with version history, view/download logged.
- **Departures page:** all departures with seats, bookings, hotels.
- **Follow-ups, notifications (history, read/unread, preferences), reports (10 reports with stated calculation methods, date filters, CSV, print), activity log (searchable, filterable), staff & roles (role/active changes, permissions matrix, profile, password change), settings.**
- **CMS:** homepage editor, website pages, navigation & footer with draft → preview → publish, locked essential routes, legal pages need `legal.approve`; Travel Journal (draft/review/publish/schedule/archive, SEO fields, featured image); Gallery (consent-gated approval, albums, ordering, alt text, YouTube/Vimeo embeds); Testimonials (consent required, photo only with consent); FAQs.
- **Public site wiring:** hero text/CTAs/background and the main navigation read published CMS content (falling back to the built-in defaults); scheduled journal articles go live when due; footer visa link fixed.

## Needs external configuration (not faked)
- **Payment gateway:** none selected. Add a provider, its secret keys as server env vars, and an Edge Function.
- **Email notifications / customer emails:** need a provider (e.g. Resend/SendGrid) plus an Edge Function. Preferences are stored already.
- **WhatsApp:** needs an approved WhatsApp Business provider. Only the architecture (preferences, communication log) exists.
- **Creating staff logins:** needs a server-side service-role key. Create the user in Supabase Auth, then add them under Staff & Roles.
- **Scheduled publishing** is released lazily (when the public journal or admin loads). For exact timing, add a `pg_cron` job calling `publish_due_articles()` every few minutes.

## Database migrations created
- `supabase/migrations/002_admin_schema.sql`: new permissions; columns on enquiries, booking_travellers, payments, documents, articles, gallery_assets, testimonials, site_content, staff_profiles, packages; tables `traveller_passports`, `visa_applications`, `refunds`, `communications`, `followups`, `app_settings`, `notification_preferences`; stricter policies for passports/documents; consent constraints; notification triggers.
- `supabase/migrations/003_admin_functions.sql`: `staff_directory`, `list_staff`, `update_my_profile`, `log_staff_event`, `list_audit`, `admin_bookings`, `staff_create_booking`, `admin_pilgrims`, `get_passport`, `set_passport`, `record_payment`, `verify_payment`, `decide_refund`, `admin_departures`, `customer_profile`, `admin_search`, `dashboard_analytics`, `report_data`, `publish_site_content`, `publish_due_articles`, `mark_all_notifications_read`.

## Environment variables
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (public by design). Never put the service-role key, payment keys or email keys in any `VITE_` variable. Optional: `VITE_ENQUIRY_ENDPOINT` (existing).

## Remaining client decisions
Payment provider; email provider; WhatsApp provider; refund and cancellation policy wording (legal pages stay unpublished until an administrator approves); who gets which role; whether Hajj booking opens for a season; real hotels, flights, prices and dates (nothing was invented); consent process for photos/testimonials.

## Testing performed
- Production-style bundle of the whole app compiled with esbuild with no errors.
- TypeScript check of the whole `src` tree with strict mode against stub React/Supabase typings: no errors in the new admin code. (Full `npm run build` and in-browser click-through could not be run in the build environment: no network to install dependencies, and the migrations were not applied.) **Please run `npm install && npm run build`, apply the migrations, and click through every route before going live.**

## Deployment
1. Apply migrations (above). 2. `npm install && npm run build`. 3. Deploy `dist/` (Vercel config included). 4. Set the two env vars. 5. In Supabase Auth enable leaked-password protection, minimum length 10, and MFA for administrators. 6. Sign in at `/admin`.
