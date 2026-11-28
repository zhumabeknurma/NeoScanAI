# VeriScan AI — pilot package

This folder contains the supplied `index-15.html` reorganized as a small static web project. The downloaded source was left unchanged.

## Project layout

- `index.html` — page structure and third-party browser libraries.
- `src/styles.css` — application CSS.
- `src/app.js` — application logic (kept as one classic script because the page uses inline event handlers and shared global state).
- `src/config.js` — public Supabase project URL and publishable key.

## Run

Serve this directory from a local HTTP server or static hosting and open `index.html` through that server. Do not use `file://` for authentication redirects, OCR workers, or Supabase flows. The external CDN libraries require internet access.

## Supabase pilot checklist

1. Confirm that `src/config.js` points at the intended Supabase project. Its browser key must be a publishable/anon key only; never place a service-role or other secret key in frontend files.
2. Deploy the `smooth-service` Edge Function expected by the app and configure its required provider secrets in Supabase Edge Function secrets.
3. Verify database migrations, Row Level Security policies, Storage bucket policies, auth redirect URLs, rate limits, and CORS origins in the actual Supabase project.
4. Test teacher, student, unauthenticated, and administrator flows with pilot accounts. Verify that retries for `submit_exam` use the same `session_id` idempotently so a lost HTTP response cannot create duplicate submissions.
5. Treat AI detection scores as advisory; keep a human review step for consequential decisions.

The Edge Function source, migrations, policies, and deployment configuration were not included with the supplied HTML, so this package alone cannot certify backend security or production readiness.
