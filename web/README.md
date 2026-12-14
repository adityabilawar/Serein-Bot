# Tech Job Apply

Web app for CS students. It finds internship and new-grad roles and prepares applications from a confirmed profile.

The existing Serein-Bot sources stay in the repository root. This app lives in `web/`.

## Run locally

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000.

Missing credentials leave the app in a setup state. When Auth0 is not configured, local setup can walk through subscription, onboarding, preferences, and the dashboard without charging a card. Live Apify results are not invented when `APIFY_TOKEN` is missing.

## Safety

The background applier opens an application URL, fills confirmed answers, and submits when the mode allows it. Verification uses the local practice form and saved fixture pages. Real employer hosts are not submitted unless `ALLOW_REAL_APPLICATIONS=true`.

## Data

Apply `supabase/schema.sql` in Supabase when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set. Until then, data stays in `web/.data`.
