# Phase 1 audit: existing admin and database (before this upgrade)

Inspected: `src/pages/admin/*`, `src/lib/auth.tsx`, `src/lib/supabase.ts`, and the live Supabase project `hhxuomzbzisrfjlrxfqw` (tables, RLS policies, SQL functions, triggers, storage buckets).

## What already existed and was kept
- Supabase staff authentication; `staff_profiles` + `role_permissions` + `has_permission()` / `is_staff()`.
- Row Level Security on every table; `audit_row()` triggers writing to `audit_logs`.
- RPCs: `create_booking`, `set_booking_status`, `record_manual_payment`, `add_staff`, `update_staff`, `report_summary`, `dashboard_summary`, `mark_notification_read`, `seats_left`, `clean_text`.
- Tables: packages, package_departures, package_accommodations, bookings, booking_travellers, booking_status_history, booking_notes, payments, enquiries, enquiry_notes, documents (+ private `travel-documents` bucket), articles, gallery_assets, testimonials, faqs, site_content, notifications, audit_logs.
- Public site code (booking wizard, packages, journal, etc.) is unchanged except the small wiring listed in IMPLEMENTATION_REPORT.md.

## What was incomplete or missing
| Area | Finding |
|---|---|
| Admin shell | Plain top-bar layout; no grouped sidebar, global search, notification centre, breadcrumbs, mobile drawer |
| Dashboard | Only simple counters from `dashboard_summary`; no charts, date filters, activity or alerts |
| Bookings | List + detail existed. **Bug:** history read `booking_status_history.created_at` but the column is `changed_at`, so history never displayed. No staff-created bookings, filters by package/payment/date, pagination, assignment UI, print/export |
| Pilgrims | `booking_travellers` held only name/type/age. No contact, group, assistance, emergency contact, document status, passport protection |
| Packages | Editor existed; no list filters, publish/unpublish/archive actions, departure editing, hotel editing, visa-arrangement field |
| Enquiries | Basic list; no priority, follow-up date, archive, Hajj statuses, conversion, communication history, customer profile |
| Visa, refunds, follow-ups, communications | No tables or screens |
| Documents | Table + private bucket existed; no UI, no status/versions, no passport-specific protection, no access logging |
| Payments | RPC only; no screen, no verification step, no refund workflow |
| CMS | `site_content` had no draft/publish separation; no editors for homepage, pages, nav/footer, journal, gallery, testimonials, FAQs |
| Settings, notifications UI, activity log UI, reports | Missing |
| Public site | Footer linked to `/umrah-visa` but the route is `/visa-assistance` (fixed) |
