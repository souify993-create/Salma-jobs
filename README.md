# Salma Jobs

**Live application:** https://salma-jobs.idhemzirah.workers.dev

A multilingual job board for Morocco and the wider MENA region.

## Current features
- English, French and Arabic interface with right-to-left layout.
- Public vacancy listings with keyword, country and category filters.
- Applications open the candidate's email app; no candidate account or application fee is required.
- In-browser CV builder with print / Save as PDF. CV information is not uploaded.
- Administrator sign-in and vacancy publishing form.
- Cloudflare Worker + Supabase Postgres and Auth.

## Database and access control
The `jobs` table is protected by Row Level Security:
- Public visitors can read published vacancies only.
- Only authenticated users whose immutable `app_metadata.role` is `admin` can create, update or delete vacancies.
- User-editable metadata is not used for authorization.

To authorize the first administrator:
1. Create the administrator account in Supabase Authentication.
2. In that user's **App Metadata**, set: `{"role":"admin"}`.
3. Sign in from the Employer workspace on the live site.

Supabase project URL: `https://vbgfpwhvxgcyehmhmlpn.supabase.co`.

## Deployment
- Worker name: `salma-jobs`
- Worker entry file: `worker.js`
- Cloudflare Worker secret: `SUPABASE_ANON_KEY` (publishable key only; never use a service-role key here).
- Configuration: `wrangler.toml`

Do not commit service-role keys, passwords, or other secrets to this public repository.
