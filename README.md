# Wetravels Nusuk Services — website

React 18 + TypeScript + Vite, backed by Supabase (project hhxuomzbzisrfjlrxfqw).

Run: `npm install && npm run dev` · build: `npm run build`.
Env (optional, defaults are built in): VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (publishable key only).

## First admin (one time)
1. Supabase dashboard → Authentication → Users → Add user (email + password).
2. SQL editor: `select public.bootstrap_super_admin('you@example.com', 'Your Name');`
3. Sign in at /admin. Add other staff from Admin → Staff.
Consider turning off public sign-ups in Supabase Auth settings.

## Notes
- Packages, departures and prices are managed in Admin → Packages. Prices stay hidden publicly until "approved" is ticked.
- No online payment: staff record bank transfers on each booking.
- Not yet run through `npm run build` in the authoring environment (no network). Run it once before deploying.

## Pilgrim portal (preview)
/login, /register and /my-booking ("My Sacred Journey") are front-end previews: forms validate input but are not yet connected to Supabase sign-in, and no booking data is shown.


## Admin platform
See `docs/ADMIN_AUDIT.md` (what existed) and `docs/IMPLEMENTATION_REPORT.md` (what was built, migrations to run first, external setup, deployment).
