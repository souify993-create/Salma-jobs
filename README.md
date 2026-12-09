# Salma Jobs

A multilingual job board for Morocco and the wider MENA region.

## Stack
- Cloudflare Worker (edge application)
- Supabase Postgres + Auth
- English, French and Arabic interface
- Candidate applications open the candidate's email app; no candidate account or CV upload is required.
- CV builder runs locally in the browser and prints/saves to PDF.

## Configuration
Set the Worker secret `SUPABASE_ANON_KEY` to the Supabase publishable/anon key for the Salma Jobs project. The Supabase URL is configured in `worker.js`.

## Database
The `jobs` table uses RLS:
- Public visitors can read published vacancies only.
- Only authenticated users whose immutable `app_metadata.role` is `admin` can create, update or delete jobs.

Create the first administrator in Supabase Auth, then set `app_metadata.role = admin` for that user from the Supabase dashboard. Do not use editable user metadata for authorization.

## Deploy
The Worker is named `salma-jobs`. Deploy `worker.js` as an ES module with the secret above configured. Never commit secret keys to this repository.
