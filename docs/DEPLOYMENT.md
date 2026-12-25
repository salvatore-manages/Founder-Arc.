# FOUNDER ARC. — Deployment Guide (Vercel + Existing FOUNDO Supabase)

This document is for developers and project owners. It is intentionally excluded from the user-facing application UI.

## 1. Existing Supabase Project (DO NOT Duplicate)
- **Project Name**: `FOUNDO`
- **Project Ref**: `lizsnejjlxneqlwfixrr`
- **Region**: `ap-south-1` (Mumbai)
- **Private Storage Bucket**: `memo-images`

No new Supabase database or schema migration is required. All new Turn 3 preferences (`benchmarkingOptIn`, `analyticsConsent`, expanded `activeGraphRange`) persist inside the existing `dashboard_preferences.preferences` JSONB column.

## 2. Required Environment Variables
Set these in **Vercel Project Settings -> Environment Variables** (Production, Preview, and Development as appropriate):

| Variable | Required | Public / Secret | Purpose |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Public | FOUNDO project URL (`https://lizsnejjlxneqlwfixrr.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Public | FOUNDO publishable client key (`sb_publishable_...`) |
| `VITE_VERCEL_ANALYTICS_ENABLED` | Optional | Public | Set `"true"` after enabling Vercel Web Analytics |
| `VITE_GA_MEASUREMENT_ID` | Optional | Public | GA4 Measurement ID (`G-XXXXXXXXXX`), loaded only after user opt-in |

> Never put a Supabase `service_role` key, database password, or private API secret into any `VITE_*` variable or frontend source file.

## 3. Vercel Build Settings
- **Framework Preset**: Vite
- **Install Command**: `npm install` (or `bun install`)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing & Headers**: Handled by `/vercel.json` (includes `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`).

## 4. Supabase Auth & Google OAuth Configuration
In the **FOUNDO Supabase Dashboard -> Authentication -> URL Configuration**:
1. Set **Site URL** to your production Vercel URL (e.g. `https://your-app.vercel.app`).
2. Add **Redirect URLs**:
   - `https://your-app.vercel.app/**`
   - `https://*.vercel.app/**` (for Vercel Preview deployments)
   - `http://localhost:3000/**` (for local development)

In **Google Cloud Console -> APIs & Services -> Credentials -> OAuth 2.0 Client IDs**:
1. Add authorized JavaScript origins: `https://your-app.vercel.app` and `http://localhost:3000`.
2. Add authorized redirect URI: `https://lizsnejjlxneqlwfixrr.supabase.co/auth/v1/callback`.
3. Confirm Google Provider is enabled in **FOUNDO Supabase -> Authentication -> Providers -> Google** with your Google Client ID and Client Secret.

## 5. Analytics Setup (Optional, Consent-Gated)
1. **Google Analytics 4**:
   - Create a GA4 web data stream and copy its `G-...` Measurement ID.
   - Set `VITE_GA_MEASUREMENT_ID` in Vercel.
   - The app only loads `gtag.js` after a user enables *"Help improve FOUNDER ARC."* inside **More -> Profile & Preferences**.
   - Only allowlisted event names (`sign_up`, `login`, `onboarding_completed`, `goal_created`, `activity_completed`, `memo_created`, `reminder_created`, `game_played`, `tool_directory_visit`) and sanitized metadata are ever sent.
2. **Vercel Analytics**:
   - Enable Web Analytics in your Vercel project dashboard.
   - Optionally install `@vercel/analytics` and inject the script or set `VITE_VERCEL_ANALYTICS_ENABLED="true"` when `window.va` is active.

## 6. Optional Future Server-Side Features
- **Anonymous Community Benchmarks**: The opt-in toggle is already persisted in `dashboard_preferences.preferences.benchmarkingOptIn`. To show real peer averages later, create a Supabase Edge Function or `SECURITY DEFINER` RPC that reads only aggregated counts from rows where `preferences->>'benchmarkingOptIn' = 'true'`, enforces a minimum cohort size (e.g., >= 20 users), and never returns individual rows.
- **Background Push Reminders**: Current reminders work reliably in-app (and via browser Notification API while open). Background delivery when closed requires Web Push (VAPID keys in server env) + scheduled Supabase Edge Function.
