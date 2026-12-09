# Salma Jobs

**Live application:** https://salma-jobs.idhemzirah.workers.dev

A multilingual job board and career resource hub for Morocco and the wider MENA region, rebuilt from the original Clean Gate concept with a new Salma Jobs identity.

## Current features
- English, French and Arabic interface with right-to-left layout.
- Pink visual identity and mobile-responsive layout.
- Public vacancy listings with keyword, country and category filters.
- Applications open the candidate's email app; no candidate account or application fee is required.
- In-browser CV builder with print / Save as PDF. CV information is not uploaded.
- Administrator sign-in and vacancy publishing form.
- Career navigation for jobs, tools, salary, cost of living, articles, AI tools and work visas.
- Job-offer comparison calculator based on figures entered by the visitor.
- Cost-of-living comparison based on visitor-entered budgets; it does not present estimates as live market data.
- Initial editorial and directory cards based on the original Clean Gate WordPress library.

## Content restoration status
The original Clean Gate WordPress export completed on 2026-12-09. Its library contains 75 pages and 10 posts. The current Salma Jobs release restores the main resource categories and selected editorial titles. Full article bodies, individual country guides, and the richer career tools are being restored in subsequent stages after review of the original source content.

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
