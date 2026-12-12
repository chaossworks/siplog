# Siplog — starter project

A minimalist, single-page personal consumption archive built with React, Vite and Supabase.

## Included
- White/black minimal dashboard
- Lifetime volume totals for energy and carbonated drinks
- Lifetime recorded caffeine total (mg)
- Water permanently shown as unlimited
- Brand leaderboard; variants roll up into their parent brand
- Add brands and variants from the website (no code changes)
- Editable volume and caffeine amount for every entry
- Latest 10 entries with relative time since they were entered
- Historical/backfill toggle with optional approximate consumption date
- Edit and delete entries
- Supabase email magic-link authentication and row-level security

## 1. Create Supabase project
1. Create a project at https://supabase.com.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Authentication → URL Configuration**, set your local URL (`http://localhost:5173`) and your eventual Netlify URL as allowed redirect URLs.
4. In **Project Settings → API**, copy the Project URL and anon/public key.

## 2. Configure locally
```bash
npm install
cp .env.example .env
```
Put your Supabase URL and anon/public key in `.env`, then:
```bash
npm run dev
```
Open the URL printed by Vite. Sign in using your email magic link.

## 3. Deploy to Netlify
1. Push this project to a GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project** and select the repository.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add environment variables in **Site configuration → Environment variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Deploy, then add the Netlify site URL to Supabase Auth's allowed redirect URLs.

## Data model notes
- `entered_at` is generated automatically by the database. It powers the relative “12 seconds ago” label.
- Normal entries do not need a consumption date; they are treated as current entries.
- For a bulk historical entry, tick **historical/backfilled**. The entry is still logged today (`entered_at`) but is not represented as today's consumption. Its actual consumption date is optional.
- Caffeine is stored as milligrams for that specific logged serving. A variant's default is only a convenient starting value and can be overridden on every entry.
- Rankings aggregate volume by brand. The variant is saved separately, but contributes to its parent brand total.

## Current starter limitations / next refinements
- This is a personal single-user starter. Supabase Auth + RLS keeps data private to the signed-in account.
- The initial dashboard has category totals for energy and carbonated drinks. Additional category cards and charts can be added after your real categories are settled.
- Water is displayed as infinity and is not included in finite volume rankings.
- For a brand with multiple variants, add the brand once, then add each variant from the website.
